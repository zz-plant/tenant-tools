import { visitPage, type Fetcher } from "./checkPage";
import { buildEmail, buildFirstEmail } from "./email";
import { checkMainIsLive } from "./mainBranch";
import { listWatchedPages, type WatchedPage } from "./pages";
import { applyVisit, type Finding, type PageState } from "./pageState";

/*
 * The site's own upkeep, run once a day by a Cloudflare cron trigger (src/worker.ts).
 *
 * Each page is visited once a week. A daily run visits a few, so each run stays small enough for
 * the Workers Free plan. A page that showed something new is visited again the next day, and is
 * reported only if it still shows it. It only reports: it never edits a rule, a link, or a review date.
 *
 * It reads and writes one KV key and no resident data. The email goes to one address, set in Cloudflare.
 */

export const UPKEEP_KV_KEY = "ops:upkeep";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_VISITS = 8;

export type UpkeepState = {
  v: 1;
  pages: Record<string, PageState>;
  /** Findings not emailed yet. They stay here until an email is accepted. */
  outbox: Finding[];
  /** The commit on main last reported as not live. */
  reportedCommit?: string;
  firstEmailSent?: true;
};

export type EmailSender = {
  send: (message: { to: string; from: string; subject: string; text: string }) => Promise<unknown>;
};

type UpkeepEnv = {
  SUBMISSIONS_KV?: KVNamespace;
  ALERT_EMAIL?: EmailSender;
  ALERT_EMAIL_TO?: string;
  ALERT_EMAIL_FROM?: string;
};

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Pages to confirm come first, then pages not visited for a week, longest wait first. */
export const pagesDue = (pages: WatchedPage[], states: Record<string, PageState>, now: number) => {
  const weekAgo = toDay(now - 7 * DAY_MS);
  const waiting = pages.filter((page) => states[page.url]?.pending);
  const due = pages
    .filter((page) => !states[page.url]?.pending && (states[page.url]?.visited ?? "") <= weekAgo)
    .sort((a, b) => (states[a.url]?.visited ?? "").localeCompare(states[b.url]?.visited ?? ""));
  const perDay = Math.ceil(pages.length / 7) + 1;
  return [...waiting, ...due.slice(0, perDay)].slice(0, MAX_VISITS);
};

const loadState = async (kv: KVNamespace): Promise<UpkeepState> => {
  const saved = await kv.get<UpkeepState>(UPKEEP_KV_KEY, { type: "json" });
  return saved?.v === 1 ? saved : { v: 1, pages: {}, outbox: [] };
};

export const runUpkeep = async (
  env: UpkeepEnv,
  options: { liveCommit: string; now?: number; fetcher?: Fetcher; pages?: WatchedPage[]; log?: (line: string) => void }
) => {
  const { liveCommit, now = Date.now(), fetcher = (url, init) => fetch(url, init), pages = listWatchedPages(), log = console.log } = options;
  const kv = env.SUBMISSIONS_KV;
  if (!kv) {
    log("upkeep: no KV, so nothing was checked");
    return;
  }
  const state = await loadState(kv);

  const urls = new Set(pages.map((page) => page.url));
  state.pages = Object.fromEntries(Object.entries(state.pages).filter(([url]) => urls.has(url)));

  for (const page of pagesDue(pages, state.pages, now)) {
    const visit = await visitPage(page, fetcher);
    const result = applyVisit(page, state.pages[page.url], visit, toDay(now));
    state.pages[page.url] = result.state;
    if (result.finding) {
      state.outbox.push(result.finding);
    }
  }

  const main = await checkMainIsLive(liveCommit, state.reportedCommit, fetcher, now);
  state.reportedCommit = main.reported;
  if (main.finding) {
    state.outbox.push(main.finding);
  }

  // Saved before the email, so a failed email never loses a finding.
  await kv.put(UPKEEP_KV_KEY, JSON.stringify(state));

  const { ALERT_EMAIL: sender, ALERT_EMAIL_TO: to, ALERT_EMAIL_FROM: from } = env;
  if (!sender || !to || !from) {
    log(`upkeep: email is not set up, ${state.outbox.length} waiting`);
    return;
  }
  const send = async (email: { subject: string; text: string }) => {
    try {
      await sender.send({ to, from, ...email });
      return true;
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      log(`upkeep: email was not accepted (${typeof code === "string" ? code : "unknown"})`);
      return false;
    }
  };
  let changed = false;
  if (!state.firstEmailSent && (await send(buildFirstEmail(pages.length)))) {
    state.firstEmailSent = true;
    changed = true;
  }
  if (state.outbox.length > 0 && (await send(buildEmail(state.outbox)))) {
    state.outbox = [];
    changed = true;
  }
  if (changed) {
    await kv.put(UPKEEP_KV_KEY, JSON.stringify(state));
  }
};
