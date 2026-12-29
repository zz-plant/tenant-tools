/*
 * Turns the City's rows into what the page shows: counts, tables, and sentences.
 * No network and no page code here, so the tests can check every number.
 */
import type { CityOpenData } from "../../cities/types";
import { formatTimelineDate } from "../dateUtils";
import { addressKey, formatAddress, type StreetAddress } from "./address";
import { linkedAddresses, ROW_LIMIT, type Building, type CityRows } from "./lookup";

export type RecordLink = { id: string; href: string };

/** One day of inspections, with the violations cited that day that are still marked open. */
export type OpenGroup = {
  date: string;
  addresses: string[];
  kinds: string[];
  items: Array<{ words: string; links: RecordLink[] }>;
};

export type TimelineEntry = { date: string; sortKey: string; what: string; link: RecordLink };

export type HearingEntry = { date: string; docket: string; result: string; href: string; earlier: boolean };

export type TopicCount = { topic: string; count: number };

export type CityReport = {
  /** First year on the detailed lists. The 311 table starts in December 2018. */
  sinceYear: number;
  addresses: string[];
  /** Why addresses that the City doesn't join are on one page, and when the present building was permitted. */
  linked: { why: string; permit: RecordLink; permitDate: string } | null;
  /** Open violations, without the ones in `earlier`. */
  open: number;
  complied: number;
  noEntry: number;
  /** Day of the newest open violation, or "" when none is open. */
  newestOpen: string;
  /** What the open violations are about. The ones since `sinceYear`, or the older ones when there are no newer ones. */
  topics: TopicCount[];
  recent: OpenGroup[];
  older: OpenGroup[];
  /** Still listed as open, but from before the permit for the present building. */
  earlier: { count: number; groups: OpenGroup[] };
  latest: { date: string; cited: number; open: number } | null;
  /** `null`: the City's site did not answer, which is not the same as zero. */
  complaints: { count: number; latest: string } | null;
  timeline: TimelineEntry[];
  hearings: { count: number; earlier: number; entries: HearingEntry[] } | null;
  permits: { count: number; latest: string; latestType: string } | null;
  /** True when a table had more rows than the page reads. */
  cut: boolean;
};

const YEARS_SHOWN = 7;
const EARLIER_NOTE = " This was before the present building.";

const day = (value: string | undefined) => (value ?? "").slice(0, 10);
export const showDate = (value: string | undefined) => formatTimelineDate(day(value));

const sentence = (value: string) => (value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value);

export const violationWords = (description: string | undefined, data: CityOpenData) => {
  const name = (description ?? "").trim();
  return data.violationWords[name] ?? sentence(name.replace(/\s+/g, " "));
};

/** Counts by subject, in the city pack's order. A name in no list is counted last. */
export const countTopics = (rows: ReadonlyArray<{ violation_description?: string }>, data: CityOpenData): TopicCount[] => {
  const topicOf = (row: { violation_description?: string }) =>
    data.violationTopics.find(({ names }) => names.includes((row.violation_description ?? "").trim()))?.topic ?? data.otherTopic;
  return [...data.violationTopics.map(({ topic }) => topic), data.otherTopic]
    .map((topic) => ({ topic, count: rows.filter((row) => topicOf(row) === topic).length }))
    .filter(({ count }) => count > 0);
};

const inspectionKinds: Record<string, string> = {
  COMPLAINT: "After a 311 complaint",
  PERIODIC: "Regular inspection",
  PERMIT: "Permit inspection",
  REGISTRATION: "Vacant building registration",
};
const inspectionKind = (category: string | undefined) => inspectionKinds[category ?? ""] ?? "Inspection";

const inspectionResults: Record<string, string> = { FAILED: "failed", PASSED: "passed", CLOSED: "closed", HOLD: "on hold" };

/** The City's own row, without the inspector's comments. */
const recordHref = (data: CityOpenData, table: keyof CityOpenData["tables"], columns: string, filter: Record<string, string>) =>
  `${data.siteUrl}/resource/${data.tables[table]}.json?${new URLSearchParams({ $select: columns, ...filter })}`;

const violationHref = (data: CityOpenData, id: string) =>
  recordHref(data, "violations", "id,violation_date,address,violation_status,violation_description,inspection_number", { id });

export const requestKind = (type: string | undefined) => {
  const kinds: Record<string, string> = {
    "Building Violation": "building complaint",
    "Buildings - Plumbing Violation": "plumbing complaint",
    "Vacant/Abandoned Building Complaint": "vacant building complaint",
    "No Building Permit and Construction Violation": "construction or permit complaint",
    "Porch Inspection Request": "porch inspection request",
    "No Air Conditioning": "no air conditioning complaint",
  };
  return kinds[type ?? ""] ?? `request, “${type ?? "no type"}”`;
};

const hearingResults: Record<string, string> = {
  Default: "Default (the person or company cited did not appear)",
  "Non-Suit": "Non-suit (the City dropped it)",
};

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

const streetNumber = (row: Record<string, string | undefined>): StreetAddress => ({
  number: Number(row.street_number),
  direction: row.street_direction ?? "",
  name: row.street_name ?? "",
  type: row.street_type ?? "",
});

const groupOpen = (rows: CityRows["violations"], data: CityOpenData): OpenGroup[] => {
  const groups = new Map<string, OpenGroup>();
  for (const row of rows) {
    const key = day(row.violation_date);
    const group: OpenGroup = groups.get(key) ?? {
      date: showDate(row.violation_date),
      addresses: [],
      kinds: [],
      items: [],
    };
    const kind = inspectionKind(row.inspection_category);
    if (!group.kinds.includes(kind)) {
      group.kinds.push(kind);
    }
    const address = formatAddress(streetNumber(row));
    if (!group.addresses.includes(address)) {
      group.addresses.push(address);
    }
    const words = violationWords(row.violation_description, data);
    const id = row.id ?? "";
    const item = group.items.find((entry) => entry.words === words);
    const link = { id, href: violationHref(data, id) };
    if (item) {
      item.links.push(link);
    } else {
      group.items.push({ words, links: [link] });
    }
    groups.set(key, group);
  }
  return [...groups.values()];
};

export const buildReport = (building: Building, rows: CityRows, data: CityOpenData, today: Date): CityReport => {
  const sinceYear = Math.max(2019, today.getFullYear() - YEARS_SHOWN);
  const since = `${sinceYear}-01-01`;
  const { violations, requests, hearings, permits } = rows;
  const { linked } = building;
  const linkedKeys = new Set(linked ? linkedAddresses(linked).map((address) => addressKey(address, data.streetAliases)) : []);
  /** True for a record at a listed building from before the permit for what stands there now. */
  const isEarlier = (row: CityRows["violations"][number], date: string | undefined) =>
    linked !== null && day(date) !== "" && day(date) < linked.permit.date && linkedKeys.has(addressKey(streetNumber(row), data.streetAliases));
  const allOpen = violations.filter((row) => row.violation_status === "OPEN");
  const open = allOpen.filter((row) => !isEarlier(row, row.violation_date));
  const earlierOpen = allOpen.filter((row) => isEarlier(row, row.violation_date));

  const recentOpen = open.filter((row) => day(row.violation_date) >= since);
  const olderOpen = open.filter((row) => day(row.violation_date) < since);

  // Every violation belongs to one inspection. The City lists only inspections that found something.
  const inspections = new Map<string, CityRows["violations"]>();
  for (const row of violations) {
    const key = row.inspection_number || `no-number-${day(row.violation_date)}`;
    inspections.set(key, [...(inspections.get(key) ?? []), row]);
  }
  const inspectionList = [...inspections.values()].sort((a, b) => day(b[0].violation_date).localeCompare(day(a[0].violation_date)));
  const latest = inspectionList.find(([row]) => !isEarlier(row, row.violation_date));

  const recentRequests = (requests ?? []).filter((row) => day(row.created_date) >= since);
  const timeline: TimelineEntry[] = [
    ...recentRequests.map((row) => {
      const number = row.sr_number ?? "";
      const closed = row.status === "Open" || !row.closed_date ? `Listed as ${(row.status ?? "open").toLowerCase()}.` : `City closed it ${showDate(row.closed_date)}.`;
      return {
        date: showDate(row.created_date),
        sortKey: row.created_date ?? "",
        what: `311 ${requestKind(row.sr_type)}, ${formatAddress(streetNumber(row))}. ${closed}${String(row.duplicate) === "true" ? " The City marked it as a duplicate." : ""}${isEarlier(row, row.created_date) ? EARLIER_NOTE : ""}`,
        link: { id: number, href: recordHref(data, "requests311", "sr_number,sr_type,street_address,status,created_date,closed_date", { sr_number: number }) },
      };
    }),
    ...inspectionList
      .filter(([row]) => day(row.violation_date) >= since)
      .map((group) => {
        const [row] = group;
        const number = row.inspection_number ?? "";
        const result = inspectionResults[row.inspection_status ?? ""];
        const cited = group.filter((entry) => entry.violation_status !== "NO ENTRY").length;
        return {
          date: showDate(row.violation_date),
          // An inspection on the day of a complaint comes after it.
          sortKey: `${day(row.violation_date)}T23:59`,
          what: `${inspectionKind(row.inspection_category)}${row.inspection_category === "COMPLAINT" ? ": inspection" : ""}, ${formatAddress(streetNumber(row))}. ${
            cited > 0 ? `${plural(cited, "violation")} cited.` : "The inspector could not get in."
          }${result ? ` Listed as ${result}.` : ""}${isEarlier(row, row.violation_date) ? EARLIER_NOTE : ""}`,
          link: {
            id: number,
            href: recordHref(data, "violations", "id,violation_date,address,violation_status,violation_description,inspection_category,inspection_status", { inspection_number: number }),
          },
        };
      }),
  ].sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  const dockets = new Map<string, CityRows["violations"]>();
  for (const row of hearings ?? []) {
    const docket = row.docket_number ?? "";
    dockets.set(docket, [...(dockets.get(docket) ?? []), row]);
  }

  return {
    sinceYear,
    addresses: building.addresses.map(({ address }) => formatAddress(address)),
    linked: linked
      ? {
          why: linked.why,
          permit: { id: linked.permit.id, href: recordHref(data, "permits", "permit_,permit_type,issue_date,street_number,street_direction,street_name", { permit_: linked.permit.id }) },
          permitDate: showDate(linked.permit.date),
        }
      : null,
    open: open.length,
    complied: violations.filter((row) => row.violation_status === "COMPLIED").length,
    noEntry: violations.filter((row) => row.violation_status === "NO ENTRY").length,
    newestOpen: showDate(open.map((row) => day(row.violation_date)).sort().at(-1)),
    topics: countTopics(recentOpen.length > 0 ? recentOpen : olderOpen, data),
    recent: groupOpen(recentOpen, data),
    older: groupOpen(olderOpen, data),
    earlier: { count: earlierOpen.length, groups: groupOpen(earlierOpen, data) },
    latest: latest
      ? {
          date: showDate(latest[0].violation_date),
          cited: latest.length,
          open: latest.filter((row) => row.violation_status === "OPEN").length,
        }
      : null,
    complaints: requests ? { count: recentRequests.length, latest: showDate(recentRequests[0]?.created_date) } : null,
    timeline,
    hearings: hearings
      ? {
          count: dockets.size,
          earlier: [...dockets.values()].filter(([row]) => isEarlier(row, row.violation_date || row.hearing_date)).length,
          entries: [...dockets.entries()].map(([docket, group]) => ({
            docket,
            earlier: isEarlier(group[0], group[0].violation_date || group[0].hearing_date),
            date: showDate(group[0].hearing_date),
            result: [...new Set(group.map((row) => row.case_disposition).filter((value): value is string => Boolean(value)))]
              .map((value) => hearingResults[value] ?? value)
              .join(", ") || "No result listed",
            href: recordHref(data, "hearings", "docket_number,address,hearing_date,case_disposition,violation_date,violation_description", { docket_number: docket }),
          })),
        }
      : null,
    permits: permits
      ? {
          count: permits.length,
          latest: showDate(permits[0]?.issue_date),
          latestType: sentence((permits[0]?.permit_type ?? "").replace(/^PERMIT\s*[–-]\s*/i, "")),
        }
      : null,
    cut: [violations, requests, hearings, permits].some((table) => (table?.length ?? 0) >= ROW_LIMIT),
  };
};
