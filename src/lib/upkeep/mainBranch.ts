import type { Fetcher } from "./checkPage";
import type { Finding } from "./pageState";

/*
 * Compares the newest change on GitHub's main branch with the change this Worker was built from.
 * They differ for long only when a release failed its tests or was put back.
 */

/** The public list of changes on main. A copy of this project should point to its own repository. */
export const MAIN_FEED_URL = "https://github.com/zz-plant/tenant-tools/commits/main.atom";
const COMMIT_URL = "https://github.com/zz-plant/tenant-tools/commit/";

/** A release needs a few minutes. Newer changes than this are left for the next day. */
const GRACE_MS = 3 * 60 * 60 * 1000;

export type MainChange = { commit: string; title: string; at: number };

export const newestChange = (feed: string): MainChange | null => {
  const entry = /<entry>([\s\S]*?)<\/entry>/.exec(feed)?.[1] ?? "";
  const commit = /Commit\/([0-9a-f]{40})/.exec(entry)?.[1];
  const at = Date.parse(/<updated>([^<]+)<\/updated>/.exec(entry)?.[1] ?? "");
  if (!commit || Number.isNaN(at)) {
    return null;
  }
  const title = (/<title>([\s\S]*?)<\/title>/.exec(entry)?.[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  return { commit, title, at };
};

/** `liveCommit` is empty when the site was deployed by hand. Then there is nothing to compare. */
export const checkMainIsLive = async (
  liveCommit: string,
  alreadyReported: string | undefined,
  fetcher: Fetcher,
  now: number
): Promise<{ reported?: string; finding?: Finding }> => {
  if (!liveCommit) {
    return { reported: alreadyReported };
  }
  try {
    const response = await fetcher(MAIN_FEED_URL, { signal: AbortSignal.timeout(20_000) });
    const change = response.ok ? newestChange(await response.text()) : null;
    if (!change || change.commit === liveCommit || change.commit === alreadyReported || now - change.at < GRACE_MS) {
      return { reported: alreadyReported };
    }
    return {
      reported: change.commit,
      finding: {
        title: `The newest change is not live: ${change.title}`,
        url: `${COMMIT_URL}${change.commit}`,
        what: "Its release failed a test, or it broke a page and the last version was put back. The site still runs the last good version. The change needs a fix.",
      },
    };
  } catch {
    // GitHub did not answer. Tomorrow's run looks again.
    return { reported: alreadyReported };
  }
};
