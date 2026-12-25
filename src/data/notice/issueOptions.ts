import type { IssueOption } from "./types";
import { accessIssue } from "./issues/access";
import { buildingIssue } from "./issues/building";
import { cityWorkIssue } from "./issues/cityWork";
import { commonIssue } from "./issues/common";
import { damageIssue } from "./issues/damage";
import { depositIssue } from "./issues/deposit";
import { entryIssue } from "./issues/entry";
import { heatIssue } from "./issues/heat";
import { leakIssue } from "./issues/leak";
import { lockoutIssue } from "./issues/lockout";
import { noTimelineIssue } from "./issues/noTimeline";
import { parkingIssue } from "./issues/parking";
import { pestsIssue } from "./issues/pests";
import { trashIssue } from "./issues/trash";

/** Problems that can be saved to the building's record. */
export const issueOptions = [
  heatIssue,
  leakIssue,
  pestsIssue,
  entryIssue,
  commonIssue,
  accessIssue,
  trashIssue,
  parkingIssue,
  cityWorkIssue,
  damageIssue,
  noTimelineIssue,
  buildingIssue,
] as const satisfies IssueOption[];

export type IssueId = (typeof issueOptions)[number]["id"];

/**
 * Every problem type, in the order of the problem menu. A lockout is first, so someone who is
 * locked out finds it without scrolling. A lockout and a deposit are `personal`: they get a notice, not a record.
 */
export const allIssues: readonly IssueOption[] = [lockoutIssue, ...issueOptions, depositIssue];

/** Short names for tight places such as filter tags. Records and notices keep the full label. */
export const issueShortLabels: Record<string, string> = Object.fromEntries(
  allIssues.map((issue) => [issue.id, issue.shortLabel])
);
