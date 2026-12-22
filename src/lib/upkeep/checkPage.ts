import { pageLines } from "./pageText";
import type { WatchedPage } from "./pages";

/** What one visit to a page showed. */
export type Visit =
  | { kind: "ok"; finalUrl: string; hash?: string; lines?: string[] }
  /** The page is gone or down. */
  | { kind: "broken"; reason: string }
  /** The site refused this checker. The page may still work for people. */
  | { kind: "refused"; reason: string };

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 25_000;
/** A page with less text than this builds itself with scripts, so its words cannot be read here. */
const MIN_TEXT = 300;

const sha256 = async (data: BufferSource) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data)), (byte) => byte.toString(16).padStart(2, "0")).join("");

const isHome = (url: URL) => url.pathname === "/" && !url.search;

export const visitPage = async (page: WatchedPage, fetcher: Fetcher): Promise<Visit> => {
  let response: Response;
  try {
    response = await fetcher(page.url, {
      headers: { "User-Agent": "TenantToolsLinkCheck/1.0 (+https://tenants.kanav.net)", Accept: "text/html,application/pdf,*/*" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    return { kind: "broken", reason: error instanceof Error && error.name === "TimeoutError" ? "It did not answer." : "It could not be opened." };
  }
  const { status } = response;
  if ([401, 403, 406, 429].includes(status) || response.headers.has("cf-mitigated")) {
    await response.body?.cancel();
    return { kind: "refused", reason: `It answered with status ${status}.` };
  }
  if (!response.ok) {
    await response.body?.cancel();
    return { kind: "broken", reason: status === 404 || status === 410 ? "The page is gone (not found)." : `It answered with error ${status}.` };
  }
  const landed = new URL(response.url || page.url);
  // Without the query: some sites put a visit number there.
  const finalUrl = `${landed.origin}${landed.pathname}`;
  if (isHome(landed) && !isHome(new URL(page.url))) {
    await response.body?.cancel();
    return { kind: "broken", reason: "The link now opens the website's home page, not this page." };
  }
  if (!page.watchText) {
    await response.body?.cancel();
    return { kind: "ok", finalUrl };
  }
  try {
    if (!(response.headers.get("content-type") ?? "").includes("html")) {
      return { kind: "ok", finalUrl, hash: await sha256(await response.arrayBuffer()) };
    }
    const lines = pageLines(await response.text());
    const text = lines.join("\n");
    return text.length < MIN_TEXT
      ? { kind: "ok", finalUrl }
      : { kind: "ok", finalUrl, hash: await sha256(new TextEncoder().encode(text)), lines };
  } catch {
    return { kind: "broken", reason: "It stopped answering part way." };
  }
};
