import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/*
 * Deploys the built site, opens its main pages, and puts the last version back if one broke.
 * Cloudflare Workers Builds runs it on `main` as the deploy command: `bun run release`.
 *
 * - Only code is put back. Records in KV and photos in R2 are not touched.
 * - A page counts as broken only if it worked just before the deploy. So a release that fixes a
 *   broken page is kept, and a page this machine cannot open at all never causes a restore.
 * - A restore ends with a failed build, so the commit on GitHub shows a red check.
 */

export type PageCheck = {
  path: string;
  status: number;
  type: string;
  /** Text every working version of the page has. Not wording: a copy change must not look like a break. */
  includes: string[];
};

const page = (path: string): PageCheck => ({
  path,
  status: 200,
  type: "text/html",
  includes: ["<main", "<h1", "</html>"],
});

export const pageChecks: PageCheck[] = [
  // The notice builder.
  { ...page("/"), includes: [...page("/").includes, "<astro-island"] },
  page("/rights"),
  page("/kit"),
  // Only the page itself. The records come from the City's site, so an outage there is not a broken release.
  page("/city-records"),
  page("/steward"),
  // A building page with no key: it must show the key panel, and never a building's records.
  page("/buildings/release-check"),
  { path: "/robots.txt", status: 200, type: "text/plain", includes: ["Sitemap:"] },
];

export const RELEASE_HEADER = "x-release";
/** Put this line in a commit message to practice a restore: a good release is put back on purpose. */
export const DRILL_LINE = /^release-drill: yes$/im;

export type ReleaseDeps = {
  siteUrl: string;
  /** Runs wrangler and returns its exit code and output. */
  wrangler: (args: string[]) => { code: number; stdout: string };
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  sleep: (ms: number) => Promise<void>;
  log: (line: string) => void;
  drill?: boolean;
};

const PAGE_TIMEOUT_MS = 20_000;
const ATTEMPTS = 3;
const RETRY_MS = 5_000;
const NEW_VERSION_WAIT_MS = 60_000;

const getPage = (deps: ReleaseDeps, path: string) =>
  deps.fetch(new URL(path, deps.siteUrl).toString(), {
    headers: { "Cache-Control": "no-cache", "User-Agent": "TenantToolsReleaseCheck/1.0" },
    signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
  });

/** What is wrong with the page, or null when it works. */
export const checkPage = async (deps: ReleaseDeps, check: PageCheck): Promise<string | null> => {
  try {
    const response = await getPage(deps, check.path);
    const body = await response.text();
    if (response.status !== check.status) {
      return `status ${response.status}`;
    }
    if (!(response.headers.get("content-type") ?? "").startsWith(check.type)) {
      return `type ${response.headers.get("content-type")}`;
    }
    const missing = check.includes.find((text) => !body.includes(text));
    if (missing) {
      return `no ${missing} in the page`;
    }
    // The page's own styles and scripts. Without them it opens but does not work.
    const files = new Set(
      [...body.matchAll(/(?:href|src|component-url|renderer-url)="(\/_astro\/[^"]+\.(?:css|js))"/g)].map((match) => match[1])
    );
    for (const file of files) {
      const asset = await getPage(deps, file);
      await asset.body?.cancel();
      if (!asset.ok) {
        return `${file} has status ${asset.status}`;
      }
    }
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

/** Problems by path. A page gets three tries, so one slow answer is not a break. */
export const findProblems = async (deps: ReleaseDeps, checks: PageCheck[]) => {
  const problems = new Map<string, string>();
  let left = checks;
  for (let attempt = 1; attempt <= ATTEMPTS && left.length > 0; attempt += 1) {
    if (attempt > 1) {
      await deps.sleep(RETRY_MS);
    }
    const results = await Promise.all(left.map(async (check) => ({ check, problem: await checkPage(deps, check) })));
    problems.clear();
    results.forEach(({ check, problem }) => problem && problems.set(check.path, problem));
    left = results.filter(({ problem }) => problem).map(({ check }) => check);
  }
  return problems;
};

/** The version visitors get now, from `wrangler deployments status --json`. */
export const liveVersion = (deps: ReleaseDeps) => {
  const { code, stdout } = deps.wrangler(["deployments", "status", "--json"]);
  if (code !== 0) {
    return null;
  }
  try {
    const { versions } = JSON.parse(stdout.slice(stdout.indexOf("{"))) as {
      versions: Array<{ version_id: string; percentage: number }>;
    };
    return [...versions].sort((a, b) => b.percentage - a.percentage)[0]?.version_id ?? null;
  } catch {
    return null;
  }
};

/** Waits until the site answers with the new version. Cloudflare needs a few seconds. */
const waitForVersion = async (deps: ReleaseDeps, version: string) => {
  for (let waited = 0; waited < NEW_VERSION_WAIT_MS; waited += RETRY_MS) {
    const seen = await getPage(deps, "/").then(
      async (response) => {
        await response.body?.cancel();
        return response.headers.get(RELEASE_HEADER);
      },
      () => null
    );
    if (seen === version) {
      return true;
    }
    await deps.sleep(RETRY_MS);
  }
  return false;
};

const listProblems = (problems: Map<string, string>) =>
  [...problems].map(([path, problem]) => `  ${path}: ${problem}`).join("\n");

/** Returns the exit code for the build. */
export const release = async (deps: ReleaseDeps): Promise<number> => {
  const { log } = deps;
  const before = liveVersion(deps);
  if (!before) {
    log("Could not read which version is live, so there would be nothing to go back to. Nothing was deployed.");
    return 1;
  }
  const alreadyFailing = await findProblems(deps, pageChecks);
  if (alreadyFailing.size > 0) {
    log(`These pages do not work from here before the deploy, so they cannot be judged after it:\n${listProblems(alreadyFailing)}`);
  }

  const deployed = deps.wrangler(["deploy"]);
  const after = liveVersion(deps);
  if (deployed.code !== 0 && (!after || after === before)) {
    log("The deploy failed. The last version is still live.");
    return 1;
  }
  if (!after || after === before) {
    log("Wrangler reported a deploy, but the live version did not change. Check the Worker's Deployments tab.");
    return 1;
  }

  if (!(await waitForVersion(deps, after))) {
    log(`The site did not say it runs version ${after} within ${NEW_VERSION_WAIT_MS / 1000} seconds. Checking the pages anyway.`);
  }
  const problems = await findProblems(
    deps,
    pageChecks.filter(({ path }) => !alreadyFailing.has(path))
  );
  if (deps.drill) {
    problems.set("(drill)", "this commit asks to practice a restore");
  }
  if (problems.size === 0) {
    if (alreadyFailing.size === pageChecks.length) {
      log("The new version is live, but no page could be checked from here.");
      return 1;
    }
    log(`The new version is live and ${pageChecks.length - alreadyFailing.size} of ${pageChecks.length} pages work.`);
    return deployed.code;
  }

  log(`The new version broke these pages:\n${listProblems(problems)}`);
  if (liveVersion(deps) !== after) {
    log("Another release went live since then, so nothing was put back.");
    return 1;
  }
  const rolledBack = deps.wrangler(["rollback", before, "--yes", "--message", "Release check failed"]);
  const live = liveVersion(deps);
  if (rolledBack.code !== 0 || live !== before) {
    log(`Could not put version ${before} back. The site is still broken. Use the Worker's Deployments tab to roll back.`);
    return 1;
  }
  await deps.sleep(RETRY_MS);
  const stillBroken = await findProblems(
    deps,
    pageChecks.filter(({ path }) => problems.has(path))
  );
  log(
    stillBroken.size === 0
      ? `Version ${before} is live again and its pages work. The change is still on main and needs a fix.`
      : `Version ${before} is live again, but these pages still fail:\n${listProblems(stillBroken)}`
  );
  return 1;
};

const runWrangler: ReleaseDeps["wrangler"] = (args) => {
  const { status, stdout, error } = spawnSync("bunx", ["wrangler", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const output = stdout ?? "";
  if (error) {
    console.error(error.message);
  }
  if (!args.includes("--json")) {
    process.stdout.write(output);
  }
  return { code: status ?? 1, stdout: output };
};

const commitMessage = () => spawnSync("git", ["log", "-1", "--format=%B"], { encoding: "utf8" }).stdout ?? "";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = await release({
    siteUrl: process.env.SITE_URL?.trim() || "https://tenants.kanav.net",
    wrangler: runWrangler,
    fetch,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (line) => console.log(line),
    drill: DRILL_LINE.test(commitMessage()),
  });
}
