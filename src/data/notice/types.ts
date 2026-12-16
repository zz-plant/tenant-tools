import type { FieldDefinitionKey } from "./fields";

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
