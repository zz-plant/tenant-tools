import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chicago } from "../src/cities/chicago";
import type { LinkedBuilding } from "../src/cities/types";
import { addressKey, formatAddress, nameVariants, parseAddress, type StreetAddress } from "../src/lib/cityRecords/address";
import {
  CityDataError,
  findBuilding,
  findStreet,
  hearingColumns,
  permitColumns,
  readRecords,
  readStreets,
  requestColumns,
  violationColumns,
  type LookupContext,
} from "../src/lib/cityRecords/lookup";
import { buildReport, countTopics, violationWords } from "../src/lib/cityRecords/report";
import { completes, suggestAddresses, type StreetRange } from "../src/lib/cityRecords/suggest";

const data = chicago.openData;
const aliases = data.streetAliases;
type Row = Record<string, string>;

const typed = (input: string) => {
  const parsed = parseAddress(input);
  assert.ok(parsed.ok, input);
  return parsed.address;
};

describe("reading a typed address", () => {
  const albion = { number: 1435, direction: "W", name: "ALBION", type: "AVE" };

  it("reads the ways people write one address, and drops the apartment", () => {
    [
      "1435 W Albion Ave",
      "1435 w. albion avenue",
      "1435 West Albion Ave., Apt 2, Chicago, IL 60626",
      "1435 W Albion Ave Apt 2",
      "1435 W Albion Ave #2B",
      "1435 W Albion Ave 411",
      "1435-1441 W Albion Ave",
      "1435 W Albion Ave Chicago IL 60626",
    ].forEach((input) => assert.deepEqual(typed(input), albion, input));
  });

  it("reads an address in another order", () => {
    assert.deepEqual(typed("W Albion Ave 1435"), albion);
    assert.deepEqual(typed("Apt 2, 1435 W Albion Ave"), albion);
    assert.deepEqual(typed("apt 2 1435 W Albion Ave"), albion);
    assert.deepEqual(parseAddress("W 63"), { ok: false, problem: "no-number" });
    assert.deepEqual(parseAddress("Avenue 5"), { ok: false, problem: "no-number" });
  });

  it("keeps a direction or a street type that is part of the name", () => {
    assert.deepEqual(typed("1856 W North Ave"), { number: 1856, direction: "W", name: "NORTH", type: "AVE" });
    assert.deepEqual(typed("1856 North Ave"), { number: 1856, direction: null, name: "NORTH", type: "AVE" });
    assert.deepEqual(typed("10700 S Avenue O"), { number: 10700, direction: "S", name: "AVENUE O", type: null });
    assert.deepEqual(typed("4700 N Broadway"), { number: 4700, direction: "N", name: "BROADWAY", type: null });
    assert.deepEqual(typed("7708 S South Shore Dr"), { number: 7708, direction: "S", name: "SOUTH SHORE", type: "DR" });
  });

  it("writes numbered streets as the City does", () => {
    assert.equal(typed("820 W 63 St").name, "63RD");
    assert.equal(typed("100 E 111th St").name, "111TH");
    assert.equal(typed("100 E 21 Pl").name, "21ST");
  });

  it("says what is missing", () => {
    assert.deepEqual(parseAddress("W Albion Ave"), { ok: false, problem: "no-number" });
    assert.deepEqual(parseAddress("1435"), { ok: false, problem: "no-street" });
  });

  it("lets nothing through that could change a query", () => {
    const { name } = typed("1435 W Albion') or 1=1 -- Ave");
    assert.match(name, /^[A-Z0-9'\- ]+$/);
  });
});

describe("street names the City's tables spell differently", () => {
  it("tries each spelling", () => {
    assert.ok(nameVariants("KING", aliases).includes("DR MARTIN L KING JR"));
    assert.ok(nameVariants("LASALLE", aliases).includes("LA SALLE"));
    assert.ok(nameVariants("MCVICKER", aliases).includes("MC VICKER"));
    assert.deepEqual(nameVariants("ALBION", aliases), ["ALBION"]);
  });

  it("treats two spellings as one address, and 63rd St and 63rd Pl as two", () => {
    const at = (name: string, type: string): StreetAddress => ({ number: 100, direction: "N", name, type });
    assert.equal(addressKey(at("LASALLE", "ST"), aliases), addressKey(at("LA SALLE", "DR"), aliases));
    assert.notEqual(addressKey(at("63RD", "ST"), aliases), addressKey(at("63RD", "PL"), aliases));
  });

  it("shows an address in ordinary letters", () => {
    assert.equal(formatAddress({ number: 820, direction: "W", name: "63RD", type: "ST" }), "820 W 63rd St");
    assert.equal(formatAddress({ number: 6200, direction: "N", name: "MCVICKER", type: "AVE" }), "6200 N McVicker Ave");
    assert.equal(formatAddress({ number: 10700, direction: "S", name: "AVENUE O", type: "" }), "10700 S Avenue O");
  });
});

/** Answers each table from `tables`, and keeps every query that was sent. */
const cityWith = (tables: Partial<Record<keyof typeof data.tables, Row[] | ((query: string) => Row[]) | number>>, linkedBuildings: readonly LinkedBuilding[] = []) => {
  const sent: Array<{ table: string; query: string }> = [];
  const context: LookupContext = {
    data: { ...data, linkedBuildings },
    fetch: async (url) => {
      const { pathname, searchParams } = new URL(url);
      const table = Object.entries(data.tables).find(([, id]) => pathname === `/resource/${id}.json`)?.[0] as keyof typeof data.tables;
      const query = searchParams.get("$query") ?? "";
      sent.push({ table, query });
      const answer = tables[table] ?? [];
      if (typeof answer === "number") return new Response("{}", { status: answer });
      return Response.json(typeof answer === "function" ? answer(query) : answer);
    },
  };
  return { context, sent };
};

const street = (direction: string, name: string, suffix: string, low: number, high: number): Row => ({
  direction, street: name, suffix, low: String(low), high: String(high),
});
const place = (address: string, group: string, latitude = 42, longitude = -87.6, extra: Row = {}): Row => {
  const [number, direction, name, type] = address.split(" ");
  return { street_number: number, street_direction: direction, street_name: name, street_type: type, property_group: group, latitude: String(latitude), longitude: String(longitude), ...extra };
};
const address = (value: string) => {
  const { number, direction, name, type } = typed(value);
  return { number, direction: direction ?? "", name, type: type ?? "" };
};
const shown = (building: { addresses: Array<{ address: StreetAddress }> }) => building.addresses.map((entry) => formatAddress(entry.address));

describe("finding the street", () => {
  it("fills in a missing direction or type when only one street fits", async () => {
    const { context } = cityWith({ streets: [street("W", "ALBION", "AVE", 1000, 7799)] });
    assert.deepEqual(await findStreet(context, typed("1435 albion")), { kind: "one", address: address("1435 W Albion Ave") });
  });

  it("asks when several streets fit", async () => {
    const { context } = cityWith({ streets: [street("W", "63RD", "ST", 1, 7199), street("W", "63RD", "PL", 432, 7199), street("E", "63RD", "ST", 1, 1599)] });
    const match = await findStreet(context, typed("820 W 63rd"));
    assert.equal(match.kind, "choose");
    assert.deepEqual(match.kind === "choose" && match.choices.map(formatAddress), ["820 W 63rd St", "820 W 63rd Pl"]);
  });

  it("asks before it uses the other side of the city", async () => {
    const { context } = cityWith({ streets: [street("W", "ALBION", "AVE", 1000, 7799)] });
    assert.equal((await findStreet(context, typed("1435 E Albion Ave"))).kind, "choose");
  });

  it("offers streets that start the same when the name is not found", async () => {
    const { context } = cityWith({ streets: (query) => (query.includes("starts_with") ? [street("W", "WABANSIA", "AVE", 1301, 7199)] : []) });
    const match = await findStreet(context, typed("2400 W Wabansya"));
    assert.deepEqual(match.kind === "none" && match.similar.map(formatAddress), ["2400 W Wabansia Ave"]);
  });
});

describe("suggesting addresses while typing", () => {
  const range = (direction: string, name: string, type: string, low = 1, high = 9999): StreetRange => ({ direction, name, type, low, high });
  const streets = [
    range("W", "ALBION", "AVE", 1000, 7799), range("N", "ALBANY", "AVE"), range("W", "63RD", "PL"), range("W", "63RD", "ST"), range("E", "63RD", "ST", 1, 1599),
    range("W", "WABANSIA", "AVE", 1301, 7199), range("S", "WABASH", "AVE"), range("W", "NORTH", "AVE"), range("S", "DR MARTIN L KING JR", "DR"), range("N", "ST LOUIS", "AVE"),
  ];
  const suggest = (input: string) => suggestAddresses(input, streets, aliases).map(formatAddress);

  it("needs a number and the start of a street", () => {
    assert.deepEqual(suggest("1435"), []);
    assert.deepEqual(suggest("alb"), []);
    assert.deepEqual(suggest("1435 a"), []);
    assert.deepEqual(suggest("1435 alb"), ["1435 N Albany Ave", "1435 W Albion Ave"]);
    assert.deepEqual(suggest("1435 w alb"), ["1435 W Albion Ave"]);
  });

  it("keeps the street while its type is half typed", () => {
    ["1435 w albion a", "1435 w albion av", "1435 w albion ave"].forEach((input) => assert.deepEqual(suggest(input), ["1435 W Albion Ave"], input));
  });

  it("leaves out streets that do not reach the number, and puts St before Pl", () => {
    assert.deepEqual(suggest("8000 63"), ["8000 W 63rd St", "8000 W 63rd Pl"]);
    assert.deepEqual(suggest("820 w 6"), ["820 W 63rd St", "820 W 63rd Pl"]);
  });

  it("finds other spellings, a street called North, and a small typing mistake", () => {
    assert.deepEqual(suggest("4500 mlk"), ["4500 S Dr Martin L King Jr Dr"]);
    assert.deepEqual(suggest("1435 saint lou"), ["1435 N St Louis Ave"]);
    assert.deepEqual(suggest("1856 north a"), ["1856 W North Ave"]);
    assert.deepEqual(suggest("2400 wabansa"), ["2400 W Wabansia Ave"]);
  });

  it("uses a single match without asking only when it changes nothing", () => {
    const albion = address("1435 W Albion Ave");
    assert.equal(completes("1435 albi", albion), true);
    assert.equal(completes("1435 e albion", albion), false);
    assert.equal(completes("1435 w albion st", albion), false);
  });

  it("reads the whole list in one request that holds no address", async () => {
    const { context, sent } = cityWith({ streets: [street("W", "ALBION", "AVE", 1000, 7799), street("N", "LSD NB", "ER", 1, 9999), { street: "NO DIRECTION" } as Row] });
    assert.deepEqual(await readStreets(context), [range("W", "ALBION", "AVE", 1000, 7799)]);
    assert.equal(sent.length, 1);
    assert.doesNotMatch(sent[0].query, /where/);
  });
});

describe("what the violations are about", () => {
  it("counts by subject, in the city pack's order", () => {
    const rows = ["PERMIT REQUIRED", "RATS", "HEAT UNIT ADEQUATELY", "ROACHES", "A NAME NOBODY LISTED"].map((violation_description) => ({ violation_description }));
    assert.deepEqual(countTopics(rows, data), [
      { topic: "Heat and hot water", count: 1 },
      { topic: "Pests", count: 2 },
      { topic: "Permits, signs, and paperwork", count: 1 },
      { topic: "Something else", count: 1 },
    ]);
  });

  it("puts every name the page has words for in one subject", () => {
    const listed = data.violationTopics.flatMap(({ names }) => [...names]);
    assert.equal(new Set(listed).size, listed.length, "a name is in two subjects");
    // "SAFE WORKING CONDITIONS" can be about any equipment, so it is counted under "Something else".
    const named = Object.entries(data.violationWords).filter(([name, words]) => !["NO ENTRY", "SAFE WORKING CONDITIONS"].includes(name) && !words.startsWith("Problem not named here"));
    assert.deepEqual(named.map(([name]) => name).filter((name) => !listed.includes(name)), []);
    assert.deepEqual(listed.filter((name) => !(name in data.violationWords)), []);
  });
});

describe("finding every address of a building", () => {
  it("joins addresses by the City's property group and by the building outline", async () => {
    const { context } = cityWith({
      buildingOutlines: [{ f_add1: "1435", t_add1: "1441", pre_dir1: "W", st_name1: "ALBION", st_type1: "AVE" }],
      violations: (query) =>
        query.includes("property_group in(") ? [place("1435 W ALBION AVE", "7"), place("6600 N NEWGARD AVE", "7")]
          : query.includes("within_circle") ? []
            : [place("1435 W ALBION AVE", "7")],
    });
    const building = await findBuilding(context, [address("1439 W Albion Ave")]);
    assert.deepEqual(shown(building), ["1439 W Albion Ave", "1435 W Albion Ave", "1437 W Albion Ave", "1441 W Albion Ave", "6600 N Newgard Ave"]);
    assert.deepEqual(building.propertyGroups, ["7"]);
  });

  it("does not join the other side of the street, or a whole block", async () => {
    const { context } = cityWith({
      buildingOutlines: [
        { f_add1: "1434", t_add1: "1440", pre_dir1: "W", st_name1: "ALBION", st_type1: "AVE" },
        { f_add1: "1401", t_add1: "1499", pre_dir1: "W", st_name1: "ALBION", st_type1: "AVE" },
      ],
    });
    assert.deepEqual(shown(await findBuilding(context, [address("1435 W Albion Ave")])), ["1435 W Albion Ave"]);
  });

  // This test has no list of linked buildings, so it shows what happens at a corner nobody checked.
  const corner = cityWith({
    requests311: [place("2400 W WABANSIA AVE", "")],
    violations: (query) =>
      query.includes("within_circle")
        ? [
            place("1700 N WESTERN AVE", "9", 42.00002, -87.6, { records: "13" }),
            place("1654 N WESTERN AVE", "8", 42.0003, -87.6, { records: "1" }),
          ]
        : query.includes("'1700'") || query.includes("property_group in(9)") ? [place("1700 N WESTERN AVE", "9")] : [],
  });

  it("does not join a corner address by itself. It lists it, the closest first", async () => {
    const building = await findBuilding(corner.context, [address("2400 W Wabansia Ave")]);
    assert.deepEqual(shown(building), ["2400 W Wabansia Ave"]);
    assert.deepEqual(building.nearby.map((entry) => [entry.addresses.map(formatAddress), entry.records]), [[["1700 N Western Ave"], 13], [["1654 N Western Ave"], 1]]);
  });

  it("joins the corner address once the resident adds it", async () => {
    const building = await findBuilding(corner.context, [address("2400 W Wabansia Ave"), address("1700 N Western Ave")]);
    assert.deepEqual(building.addresses.map(({ because }) => because), ["typed", "added"]);
    assert.deepEqual(building.propertyGroups, ["9"]);
  });

  it("says when it could not check nearby addresses", async () => {
    const { context } = cityWith({});
    assert.equal((await findBuilding(context, [address("1 W Albion Ave")])).nearbyChecked, false);
  });
});

const building = {
  addresses: [
    { address: address("1435 W Albion Ave"), because: "typed" as const },
    { address: address("1437 W Albion Ave"), because: "outline" as const },
  ],
  propertyGroups: ["7"],
  linked: null,
  nearby: [],
  nearbyChecked: true,
};
const violation = (id: string, date: string, status: string, inspection: string, extra: Row = {}): Row => ({
  ...place("1435 W ALBION AVE", "7"), id, violation_date: `${date}T00:00:00.000`, violation_status: status,
  violation_description: "PARAPET", inspection_number: inspection, inspection_status: "FAILED", inspection_category: "PERIODIC", ...extra,
});
const today = new Date("2026-12-25T18:00:00Z");

describe("reading the records", () => {
  it("never asks for text or names that could identify a person", async () => {
    const { context, sent } = cityWith({ violations: [violation("1", "2026-07-16", "OPEN", "5")] });
    await findBuilding(context, [address("1435 W Albion Ave")]);
    await readRecords(context, building);
    const asked = [violationColumns, requestColumns, hearingColumns, permitColumns, ...sent.map(({ query }) => query)].join("\n");
    assert.doesNotMatch(asked, /comment|inspector_id|respondent|contact_|work_description|violation_location|select \*/i);
    assert.ok(sent.every(({ query }) => /^select (?!\*)/.test(query)));
    const report = buildReport(building, await readRecords(context, building), data, today);
    assert.doesNotMatch(decodeURIComponent(JSON.stringify(report)), /inspector_comments|respondents|contact_/);
  });

  it("keeps a table that did not answer apart from an empty one", async () => {
    const { context } = cityWith({ requests311: 404 });
    const report = buildReport(building, await readRecords(context, building), data, today);
    assert.equal(report.complaints, null);
    assert.equal(report.hearings?.count, 0);
  });

  it("shows nothing at all when the violations did not load", async () => {
    const { context } = cityWith({ violations: 404 });
    await assert.rejects(readRecords(context, building), CityDataError);
  });
});

describe("the report", () => {
  const rows = {
    violations: [
      violation("1", "2026-07-16", "OPEN", "50"),
      violation("2", "2026-07-16", "OPEN", "50", { violation_description: "CHIMNEY" }),
      violation("3", "2026-07-16", "COMPLIED", "50"),
      violation("4", "2019-08-01", "NO ENTRY", "40"),
      violation("5", "2011-12-15", "OPEN", "30"),
    ],
    requests: [
      { ...place("1437 W ALBION AVE", ""), sr_number: "SR26-1", sr_type: "Building Violation", status: "Completed", created_date: "2026-07-01T00:44:46.000", closed_date: "2026-07-22T09:00:00.000" },
      { ...place("1435 W ALBION AVE", ""), sr_number: "SR18-1", sr_type: "Building Violation", status: "Completed", created_date: "2018-12-20T00:44:46.000" },
    ],
    hearings: [
      { ...place("1435 W ALBION AVE", ""), docket_number: "D1", hearing_date: "2020-01-02T00:00:00.000", case_disposition: "Liable" },
      { ...place("1435 W ALBION AVE", ""), docket_number: "D1", hearing_date: "2020-01-02T00:00:00.000", case_disposition: "Non-Suit" },
    ],
    permits: [],
  };
  const report = buildReport(building, rows, data, today);

  it("counts what the City lists", () => {
    assert.deepEqual([report.open, report.complied, report.noEntry], [3, 1, 1]);
    assert.deepEqual(report.latest, { date: "Jul 16, 2026", cited: 3, open: 2 });
    assert.deepEqual(report.complaints, { count: 1, latest: "Jul 1, 2026" });
    assert.equal(report.hearings?.count, 1);
    assert.equal(report.hearings?.entries[0].result, "Liable, Non-suit (the City dropped it)");
  });

  it("puts old open violations in their own list", () => {
    assert.equal(report.sinceYear, 2019);
    assert.deepEqual(report.recent.map((group) => group.date), ["Jul 16, 2026"]);
    assert.equal(report.recent[0].items.length, 2);
    assert.deepEqual(report.older.map((group) => group.date), ["Dec 15, 2011"]);
  });

  it("puts complaints and inspections in one list, newest first", () => {
    assert.deepEqual(report.timeline.map((entry) => entry.date), ["Jul 16, 2026", "Jul 1, 2026", "Aug 1, 2019"]);
    assert.equal(report.timeline[0].what, "Regular inspection, 1435 W Albion Ave. 3 violations cited. Listed as failed.");
    assert.equal(report.timeline[1].what, "311 building complaint, 1437 W Albion Ave. City closed it Jul 22, 2026.");
    assert.match(report.timeline[2].what, /The inspector could not get in\./);
  });

  it("uses plain words, and the City's own name when there are none", () => {
    assert.match(violationWords("CHIMNEY", data), /^Chimney needs repair$/);
    assert.equal(violationWords("SOME NEW  NAME", data), "Some new name");
    assert.match(violationWords("", data), /inspector's notes/);
  });
});

describe("buildings linked by hand", () => {
  const linkedBuilding: LinkedBuilding = {
    streets: [
      { direction: "W", name: "ALBION", type: "AVE", numbers: [1400] },
      { direction: "N", name: "NEWGARD", type: "AVE", numbers: [6500, 6502] },
    ],
    why: "It is one corner building.",
    permit: { id: "P1", date: "2020-05-01" },
  };
  const row = (id: string, date: string, at = "6500 N NEWGARD AVE") => ({ ...violation(id, date, "OPEN", `i${id}`), ...place(at, "3") });
  const violations = [row("1", "2022-02-02"), row("2", "2017-01-01"), row("3", "2010-01-01")];
  const city = (rows: Row[]) =>
    cityWith({
      violations: rows,
      requests311: (query) => (query.includes("sr_number") ? [{ ...place("6502 N NEWGARD AVE", ""), sr_number: "SR19-1", sr_type: "Building Violation", status: "Completed", created_date: "2019-06-01T00:00:00.000", closed_date: "2019-07-01T00:00:00.000" }] : []),
      hearings: [{ ...place("6500 N NEWGARD AVE", ""), docket_number: "D1", hearing_date: "2020-09-01T00:00:00.000", violation_date: "2017-01-01T00:00:00.000", case_disposition: "Liable" }],
    }, [linkedBuilding]);
  const look = async (rows: Row[], ...typedAddresses: string[]) => {
    const { context } = city(rows);
    const found = await findBuilding(context, typedAddresses.map(address));
    return { found, report: buildReport(found, await readRecords(context, found), data, today) };
  };

  it("brings in every address, whichever one is typed", async () => {
    const all = ["1400 W Albion Ave", "6500 N Newgard Ave", "6502 N Newgard Ave"];
    for (const one of all) {
      const { found } = await look(violations, one);
      assert.equal(shown(found)[0], one);
      assert.deepEqual(shown(found).sort(), all);
    }
    assert.equal((await look(violations, "1402 W Albion Ave")).found.linked, null);
  });

  it("does not count records from before the present building as its own", async () => {
    const { report } = await look(violations, "1400 W Albion Ave");
    assert.equal(report.open, 1);
    assert.equal(report.earlier.count, 2);
    assert.deepEqual(report.latest, { date: "Feb 2, 2022", cited: 1, open: 1 });
    assert.deepEqual([report.recent.length, report.older.length], [1, 0]);
    assert.match(report.timeline.find(({ link }) => link.id === "SR19-1")?.what ?? "", /This was before the present building\.$/);
    assert.doesNotMatch(report.timeline[0].what, /before the present building/);
    // The hearing was later, but the violation was not.
    assert.equal(report.hearings?.earlier, 1);
    assert.equal(report.hearings?.entries[0].earlier, true);
    assert.equal(report.linked?.permitDate, "May 1, 2020");
  });

  it("still shows old records when the present building has none", async () => {
    const { report } = await look([row("2", "2017-01-01")], "1400 W Albion Ave");
    assert.deepEqual([report.open, report.earlier.count, report.latest], [0, 1, null]);
  });

  it("does not use the permit date for another address the resident adds", async () => {
    const { report } = await look([row("4", "2017-01-01", "1410 W ALBION AVE")], "1410 W Albion Ave", "1400 W Albion Ave");
    assert.deepEqual([report.open, report.earlier.count], [1, 0]);
  });

  it("lists each address once, with a reason that names no one", () => {
    const keys = data.linkedBuildings.flatMap(({ streets }) =>
      streets.flatMap(({ numbers, ...rest }) => numbers.map((number) => addressKey({ number, ...rest }, aliases))));
    assert.equal(new Set(keys).size, keys.length);
    for (const { streets, why, permit } of data.linkedBuildings) {
      assert.ok(streets.length > 1);
      assert.match(permit.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(why, /^It is one .+\.$/);
      assert.doesNotMatch(why, /owner|landlord|manage|\bLLC\b|\bInc\b/i);
    }
  });
});

describe("plain words for violations", () => {
  it("does not blame anyone or call anything illegal", () => {
    for (const [name, words] of Object.entries(data.violationWords)) {
      assert.doesNotMatch(words, /landlord|illegal|refus|neglect|fail(?:ed|s) to/i, name);
      assert.match(words, /^[A-Z]/, name);
    }
  });
});

describe("the City's terms for using its data", () => {
  it("shows the disclaimer the City requires, word for word, before and after a lookup", () => {
    assert.equal(
      data.disclaimer,
      "This site provides applications using data that has been modified for use from its original source, www.cityofchicago.org, the official website of the City of Chicago. The City of Chicago makes no claims as to the content, accuracy, timeliness, or completeness of any of the data provided at this site. The data provided at this site is subject to change at any time. It is understood that the data provided at this site is being used at one’s own risk."
    );
    const page = readFileSync("src/pages/city-records.astro", "utf8");
    assert.match(page, /<p class="helper city-records-terms">\s*\{city\.openData\.disclaimer\}/);
  });
});
