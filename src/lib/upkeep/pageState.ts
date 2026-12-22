import type { Visit } from "./checkPage";
import type { WatchedPage } from "./pages";
import { changedLines } from "./pageText";

/** What is remembered about a page between visits. */
export type PageState = {
  /** `YYYY-MM-DD` of the last visit. */
  visited: string;
  /** Where the link ended up on the first good visit. */
  finalUrl?: string;
  /** The text that a person has already been told about, or the first text seen. */
  hash?: string;
  lines?: string[];
  /** Something new, seen once. It is reported only if the next day's visit shows the same. */
  pending?: { key: string; lines?: string[]; tries: number };
  /** The last problem reported, so it is reported once. */
  reported?: string;
  /** Visits in a row where the site refused this checker. */
  refused?: number;
  /** The text is different on every visit, so it is no longer compared. */
  unstable?: true;
  /** The page shows its text with scripts only, so there is nothing to compare. */
  unreadable?: true;
};

/** One thing for the email. */
export type Finding = { title: string; url: string; what: string; details?: string[] };

const REFUSED_LIMIT = 3;
const UNSTABLE_LIMIT = 3;

/** Applies one visit. Returns the new state, and a finding when there is something new to tell. */
export const applyVisit = (
  page: WatchedPage,
  previous: PageState | undefined,
  visit: Visit,
  today: string
): { state: PageState; finding?: Finding } => {
  const state: PageState = { ...previous, visited: today };
  const pending = state.pending;
  delete state.pending;
  const finding = (what: string, details?: string[]): Finding => ({ title: page.title, url: page.url, what, details });

  if (visit.kind === "refused") {
    state.refused = (state.refused ?? 0) + 1;
    return state.refused === REFUSED_LIMIT
      ? { state, finding: finding(`The website refused the check ${REFUSED_LIMIT} times in a row, so this page is not being checked. Open it yourself now and then.`) }
      : { state };
  }
  delete state.refused;

  const tries = (pending?.tries ?? 0) + 1;
  /** True on the second visit in a row that shows the same new thing. */
  const confirmed = (key: string, lines?: string[]) => {
    if (pending?.key === key) {
      return true;
    }
    state.pending = { key, lines, tries };
    return false;
  };

  if (visit.kind === "broken") {
    if (state.reported === "broken" || !confirmed("broken")) {
      return { state };
    }
    state.reported = "broken";
    return { state, finding: finding(`This link is broken. ${visit.reason}`) };
  }
  if (state.reported === "broken") {
    delete state.reported;
  }

  if (!state.finalUrl) {
    state.finalUrl = visit.finalUrl;
  } else if (state.finalUrl !== visit.finalUrl) {
    if (!confirmed(`moved ${visit.finalUrl}`)) {
      return { state };
    }
    state.finalUrl = visit.finalUrl;
    return { state, finding: finding("This link now goes to a different address. Check that it is still the right page.", [visit.finalUrl]) };
  }

  if (!page.watchText || state.unstable) {
    return { state };
  }
  if (!visit.hash) {
    if (state.unreadable || (state.hash && !confirmed("unreadable"))) {
      return { state };
    }
    state.unreadable = true;
    return { state, finding: finding("This rule page shows its text with scripts, so changes to it cannot be spotted. Its link is still checked. Read it yourself when you review the rules.") };
  }
  delete state.unreadable;
  if (!state.hash) {
    state.hash = visit.hash;
    state.lines = visit.lines;
    return { state };
  }
  if (state.hash === visit.hash) {
    return { state };
  }
  if (confirmed(`changed ${visit.hash}`)) {
    const diff = changedLines(state.lines ?? [], visit.lines ?? []);
    state.hash = visit.hash;
    state.lines = visit.lines;
    return {
      state,
      finding: finding(visit.lines ? "The text on this rule page changed." : "This rule document was replaced with a new file.", [
        ...diff.removed.map((line) => `Before: ${line}`),
        ...diff.added.map((line) => `Now: ${line}`),
      ]),
    };
  }
  if (tries > UNSTABLE_LIMIT) {
    delete state.pending;
    delete state.lines;
    state.unstable = true;
    return { state, finding: finding("The text on this rule page is different on every visit, so changes to it cannot be spotted. Its link is still checked.") };
  }
  return { state };
};
