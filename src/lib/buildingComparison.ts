import { loadBuildingSubmissions } from "./buildingDashboard";
import { countAsks, daysOpen, summarizeWins } from "./followUp";
import { formatIssueLabel } from "./noticeUtils";
import type { RecordEvent } from "./recordEvents";
import { formatResidentReportCount } from "./reportCount";
import { listRecordEvents } from "./storage/recordEvents";
import { fetchSubmissionRecord } from "./storage/submissions";
import type { SubmissionRecord } from "./submissions";

/*
 * Side-by-side counts for every building a steward manages, so a group can see when the same
 * problem shows up in more than one building.
 *
 * Only counts and dates. No record text, zones, ticket numbers, or evidence. Counts of people
 * ("me too") are bucketed like everywhere else. Counts of records and asks are not: they count
 * problems and notices, not residents. The page says nothing about who owns or manages a building.
 */

export type BuildingRecords = {
  building: string;
  records: SubmissionRecord[];
  eventsByRecord: Map<string, RecordEvent[]>;
  /** Records the building has, open or resolved, merged duplicates left out. */
  totalRecords: number;
};

export type BuildingComparisonRow = {
  building: string;
  open: number;
  newLast30Days: number;
  oldestOpenDays: number | null;
  /** Times residents asked management about the open problems. */
  asksOnOpen: number;
  open311: number;
  /** "Me too" on open problems, bucketed: "0", "<3", or the number. */
  meTooOnOpen: string;
  fixedLast90Days: number;
  /** Records counted, and records the building has. Less than the total when the page hit its read limit. */
  counted: number;
  totalRecords: number;
};

export type IssueAcrossBuildings = {
  issue: string;
  issueLabel: string;
  /** Open problems of this type, one count per building, in the order of `rows`. */
  openByBuilding: number[];
  buildingsWithOpen: number;
};

export type BuildingComparison = {
  today: string;
  rows: BuildingComparisonRow[];
  issues: IssueAcrossBuildings[];
  /** Issue types open in two or more buildings, most buildings first. */
  sharedIssues: IssueAcrossBuildings[];
  totals: { open: number; asksOnOpen: number; buildingsWithOpen: number };
  notes: string[];
};

const addDaysIso = (isoDate: string, days: number) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

const labelOf = (record: SubmissionRecord) => formatIssueLabel(record.issueLabel || record.issue);

const toRow = ({ building, records, eventsByRecord, totalRecords }: BuildingRecords, today: string): BuildingComparisonRow => {
  const live = records.filter((record) => record.building === building && !record.mergedInto);
  const open = live.filter((record) => record.status === "open");
  const monthAgo = addDaysIso(today, -30);
  const quarterAgo = addDaysIso(today, -90);
  const openDays = open.map((record) => daysOpen(record.startDate || record.reportDate, today));
  return {
    building,
    open: open.length,
    newLast30Days: live.filter((record) => (record.startDate || record.reportDate || record.createdAt.slice(0, 10)) >= monthAgo)
      .length,
    oldestOpenDays: openDays.length > 0 ? Math.max(...openDays) : null,
    asksOnOpen: open.reduce((total, record) => total + countAsks(record, eventsByRecord.get(record.id) ?? []).count, 0),
    open311: open.filter((record) => Boolean(record.ticketNumber || record.ticketDate)).length,
    meTooOnOpen: formatResidentReportCount(open.reduce((total, record) => total + (record.reportCount || 0), 0)),
    fixedLast90Days: summarizeWins(live, eventsByRecord, quarterAgo).total,
    counted: live.length,
    totalRecords: Math.max(totalRecords, live.length),
  };
};

/** Builds the comparison from records already loaded. Buildings keep the order they are given in. */
export const buildBuildingComparison = (buildings: BuildingRecords[], today: string): BuildingComparison => {
  const rows = buildings.map((entry) => toRow(entry, today));

  const issueLabels = new Map<string, string>();
  const openCounts = new Map<string, number[]>();
  buildings.forEach((entry, index) => {
    entry.records
      .filter((record) => record.building === entry.building && !record.mergedInto && record.status === "open")
      .forEach((record) => {
        if (!issueLabels.has(record.issue)) {
          issueLabels.set(record.issue, labelOf(record));
        }
        const counts = openCounts.get(record.issue) ?? buildings.map(() => 0);
        counts[index] += 1;
        openCounts.set(record.issue, counts);
      });
  });

  const issues = [...openCounts.entries()]
    .map(([issue, openByBuilding]) => ({
      issue,
      issueLabel: issueLabels.get(issue) ?? issue,
      openByBuilding,
      buildingsWithOpen: openByBuilding.filter((count) => count > 0).length,
    }))
    .sort(
      (a, b) =>
        b.buildingsWithOpen - a.buildingsWithOpen ||
        b.openByBuilding.reduce((x, y) => x + y, 0) - a.openByBuilding.reduce((x, y) => x + y, 0) ||
        a.issueLabel.localeCompare(b.issueLabel)
    );

  return {
    today,
    rows,
    issues,
    sharedIssues: issues.filter((issue) => issue.buildingsWithOpen >= 2),
    totals: {
      open: rows.reduce((total, row) => total + row.open, 0),
      asksOnOpen: rows.reduce((total, row) => total + row.asksOnOpen, 0),
      buildingsWithOpen: rows.filter((row) => row.open > 0).length,
    },
    notes: [
      "Resident-reported. Not verified.",
      "\"Me too\" counts under 3 show as <3.",
      "This page shows counts only. It does not say who owns or manages a building.",
      "This is for information only and is not legal advice.",
    ],
  };
};

/**
 * Most records the page reads in one visit, across all buildings. Each record costs one KV read and
 * one KV listing, and a Worker request has a limit on these. A building past the limit shows how
 * many records were counted.
 */
export const COMPARISON_RECORD_BUDGET = 300;

/** Loads open and resolved records with their dated facts for each building, within the read budget. */
export const loadBuildingComparisonRecords = async (
  kv: KVNamespace,
  buildingIds: string[],
  budget = COMPARISON_RECORD_BUDGET
): Promise<BuildingRecords[]> => {
  let remaining = budget;
  const result: BuildingRecords[] = [];
  for (const building of buildingIds) {
    const summaries = (await loadBuildingSubmissions({ kv, buildingId: building, maxEntries: 200 })).filter(
      (entry) => !entry.mergedInto && (entry.status === "open" || entry.status === "resolved")
    );
    // Open records first, so a building past the budget still shows its open problems.
    const ordered = [...summaries.filter((entry) => entry.status === "open"), ...summaries.filter((entry) => entry.status !== "open")];
    const records: SubmissionRecord[] = [];
    const eventsByRecord = new Map<string, RecordEvent[]>();
    for (const summary of ordered) {
      if (remaining <= 0) {
        break;
      }
      remaining -= 1;
      const record = await fetchSubmissionRecord(kv, summary.id);
      if (record && record.building === building && !record.mergedInto) {
        records.push(record);
        eventsByRecord.set(record.id, await listRecordEvents(kv, record.id));
      }
    }
    result.push({ building, records, eventsByRecord, totalRecords: summaries.length });
  }
  return result;
};
