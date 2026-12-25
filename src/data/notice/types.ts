import type { FieldDefinitionKey } from "./fields";

/** One line in "What usually happens next". It opens `unlockDay` days after the start date (AGENTS.md §6.1). */
export type NextStepDefinition = {
  label: string;
  unlockDay: number;
  calendarLabel: string;
  detail: string;
};

/**
 * A problem of one household, such as a lockout. A record of it would show neighbors who it is
 * about, and there is no "Me too", so the builder makes the notice and does not save a record.
 * `submissions.ts` turns these away as well.
 */
export type PersonalIssue = {
  /** The answer that stands in for "When did this problem start?". */
  dateField: "eventDate" | "moveOutDate";
  dateLabel: string;
  emailSubject: string;
  /** Repair notices follow up after 3 and 6 days. These have their own times. */
  steps: readonly NextStepDefinition[];
  /** Short tips shown above the notice. */
  tips?: readonly string[];
};

/**
 * One problem type. Each type has one file in `issues/`, and everything about it is set there.
 * Its icon and its color stay in `issueIcons.tsx` and the styles; tests/issue-registry.test.ts
 * checks that a new type has both.
 */
export type IssueOption = {
  id: string;
  label: string;
  /** For tight places such as filter tags. Records and notices keep the full label. */
  shortLabel: string;
  /** The extra form fields for this problem, in order. */
  fields: readonly FieldDefinitionKey[];
  /** A resident may think about paying less rent for it, so the builder warns that this can lead to an eviction case. */
  rentCredit?: true;
  /** Organizers can count it door to door on the canvass page. */
  canvass?: true;
  /** One household's problem. The builder does not save it to the building's record. */
  personal?: PersonalIssue;
  /**
   * Notice text by stage, then language. `en` is Standard English. Other languages are unreviewed
   * drafts kept for reviewers (docs/translations.md). Residents see only reviewed catalog text.
   */
  notices: Record<string, Record<string, string>>;
  /** Very simple English, one text per notice stage (A first notice, B follow-up, C final reminder). */
  simple: {
    A: string;
    B: string;
    C: string;
  };
};
