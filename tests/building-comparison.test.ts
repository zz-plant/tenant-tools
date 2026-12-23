import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildBuildingComparison, loadBuildingComparisonRecords, type BuildingRecords } from "../src/lib/buildingComparison";
import { foldBuildingId, parseBuildingLines } from "../src/lib/buildingLines";
import { getBuildingOptions } from "../src/data/buildings";
import { isBuildingListed, listUnlistedBuildings, parseKeyRegistry } from "../src/lib/access/registry";
import type { RecordEvent } from "../src/lib/recordEvents";
import type { SubmissionRecord } from "../src/lib/submissions";
import { lintVerySimpleEnglish } from "../src/lib/copyLint";
import { saveSubmissionRecord } from "../src/lib/storage/submissions";
import { asKv, createMockKv } from "./helpers/mockKv";

const today = "2026-12-16";

const record = (overrides: Partial<SubmissionRecord>): SubmissionRecord => ({
  id: "r1",
  building: "Building A",
  issue: "leak",
  issueLabel: "Water leak / ceiling leak / water damage",
  stage: "A",
  language: "en",
  portfolio: "other",
  startDate: "2026-12-01",
  reportDate: "2026-12-01",
  reportCount: 1,
  simpleEnglish: true,
  zone: "",
  issueDetails: {},
  createdAt: "2026-12-01T00:00:00.000Z",
  status: "open",
  ...overrides,
});

const event = (id: string, type: RecordEvent["type"], date: string): RecordEvent => ({ id, type, date });

const building = (name: string, records: SubmissionRecord[], events: [string, RecordEvent[]][] = []): BuildingRecords => ({
  building: name,
  records,
  eventsByRecord: new Map(events),
  totalRecords: records.length,
});

describe("buildBuildingComparison", () => {
  it("counts open problems per building and finds the same problem in more than one building", () => {
    const comparison = buildBuildingComparison(
      [
        building(
          "Building A",
          [
            record({ id: "a1", issue: "leak", startDate: "2026-09-01", reportDate: "2026-09-01", reportCount: 2, ticketNumber: "SR26-1" }),
            record({ id: "a2", issue: "heat", issueLabel: "No heat", reportCount: 2 }),
            record({ id: "a3", issue: "pests", issueLabel: "Pests", status: "resolved", startDate: "2026-11-01", reportDate: "2026-11-01" }),
          ],
          [["a3", [event("e1", "repair_completed", "2026-11-20")]]]
        ),
        building("Building B", [record({ id: "b1", building: "Building B", issue: "leak", reportCount: 1 })]),
        building("Building C", []),
      ],
      today
    );

    const [a, b, c] = comparison.rows;
    assert.equal(a.open, 2);
    assert.equal(a.oldestOpenDays, 106);
    assert.equal(a.open311, 1);
    assert.equal(a.meTooOnOpen, "4");
    assert.equal(a.fixedLast90Days, 1);
    assert.equal(a.newLast30Days, 1);
    assert.equal(b.open, 1);
    assert.equal(b.meTooOnOpen, "<3");
    assert.equal(c.open, 0);
    assert.equal(c.oldestOpenDays, null);
    assert.equal(c.meTooOnOpen, "0");

    assert.equal(comparison.issues[0].issue, "leak");
    assert.deepEqual(comparison.issues[0].openByBuilding, [1, 1, 0]);
    assert.deepEqual(
      comparison.sharedIssues.map((issue) => issue.issue),
      ["leak"]
    );
    assert.deepEqual(comparison.totals, { open: 3, asksOnOpen: 3, buildingsWithOpen: 2 });
  });

  it("leaves out merged records and records from another building", () => {
    const comparison = buildBuildingComparison(
      [building("Building A", [record({ id: "a1" }), record({ id: "a2", mergedInto: "a1" }), record({ id: "x", building: "Building B" })])],
      today
    );
    assert.equal(comparison.rows[0].open, 1);
    assert.equal(comparison.rows[0].counted, 1);
  });

  it("says it shows counts only, in plain words", () => {
    const comparison = buildBuildingComparison([building("Building A", [])], today);
    assert.ok(comparison.notes.some((note) => note.includes("Owners and managers aren't listed")));
    for (const note of comparison.notes) {
      assert.deepEqual(lintVerySimpleEnglish(note).warnings, [], note);
    }
  });
});

describe("loadBuildingComparisonRecords", () => {
  it("stops at the read limit and says how many records the building has", async () => {
    const kv = asKv(createMockKv());
    for (let index = 0; index < 4; index += 1) {
      await saveSubmissionRecord(kv, record({ id: `a${index}`, createdAt: `2026-12-0${index + 1}T00:00:00.000Z` }));
    }
    const [entry] = await loadBuildingComparisonRecords(kv, ["Building A"], 2);
    assert.equal(entry.records.length, 2);
    assert.equal(entry.totalRecords, 4);
  });
});

describe("parseBuildingLines", () => {
  it("keeps one address on each line and drops blanks and repeats", () => {
    assert.deepEqual(parseBuildingLines(" 100  N Main St \n\n100 n main st\r\n200 S Oak Ave\n"), ["100 N Main St", "200 S Oak Ave"]);
    assert.equal(foldBuildingId(" 100  N MAIN St"), "100 n main st");
  });
});

describe("public building menu", () => {
  const keys = { "Building A": "a", "Building B": "b" };

  it("hides a building a steward marked not listed", () => {
    assert.deepEqual(
      getBuildingOptions(keys, { unlisted: ["Building B"] }).map((option) => option.id),
      ["Building A"]
    );
  });

  it("still shows a hidden building to a device whose key opens it", () => {
    assert.deepEqual(
      getBuildingOptions(keys, { unlisted: ["Building B"], residentBuildings: ["Building B"] }).map((option) => option.id),
      ["Building A", "Building B"]
    );
    assert.equal(getBuildingOptions(keys, { unlisted: ["Building B"], residentBuildings: ["*"] }).length, 2);
  });

  it("keeps the menu empty when every keyed building is hidden", () => {
    assert.deepEqual(getBuildingOptions({ "Building A": "a" }, { unlisted: ["Building A"] }), []);
  });

  it("reads the listed setting from the key registry", () => {
    const registry = parseKeyRegistry({
      v: 1,
      buildings: {
        "Building A": { hash: "a".repeat(64), issuedAt: "2026-12-16T00:00:00Z" },
        "Building B": { hash: "b".repeat(64), issuedAt: "2026-12-16T00:00:00Z", listed: false },
        "Building C": { hash: "c".repeat(64), issuedAt: "2026-12-16T00:00:00Z", listed: "no" },
      },
    });
    assert.deepEqual(listUnlistedBuildings(registry), ["Building B"]);
    assert.equal(isBuildingListed(registry, "Building A"), true);
    assert.equal(isBuildingListed(registry, "Building C"), true);
    assert.equal(registry.buildings["Building C"].listed, undefined);
  });
});
