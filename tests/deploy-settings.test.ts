import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { getBuildingOptions, getPreferredBuilding, parseDefaultBuildings } from "../src/data/buildings";
import { normalizePortfolioId, portfolioOptions } from "../src/data/portfolioOptions";
import { parseSubmissionRecord, validateSubmissionInput } from "../src/lib/submissions";

describe("DEFAULT_BUILDINGS setting", () => {
  it("reads ids separated by commas or new lines, in order, without repeats", () => {
    assert.deepEqual(parseDefaultBuildings("100 N Main St, 200 S Oak Ave\n100 N Main St\n\n"), [
      "100 N Main St",
      "200 S Oak Ave",
    ]);
  });

  it("is empty when the setting is missing", () => {
    assert.deepEqual(parseDefaultBuildings(undefined), []);
    assert.deepEqual(parseDefaultBuildings(""), []);
  });

  it("skips entries that fail the building id check", () => {
    assert.deepEqual(parseDefaultBuildings("100 N Main St, call 312-555-0100"), ["100 N Main St"]);
  });

  it("fills the menu only when no building has a key", () => {
    const defaultBuildings = ["200 S Oak Ave", "100 N Main St"];
    assert.deepEqual(
      getBuildingOptions({}, { defaultBuildings }).map((option) => option.id),
      ["100 N Main St", "200 S Oak Ave"]
    );
    assert.deepEqual(
      getBuildingOptions({ "300 W Elm St": "k" }, { defaultBuildings }).map((option) => option.id),
      ["300 W Elm St"]
    );
    assert.deepEqual(getBuildingOptions({}), []);
  });

  it("picks the first setting building that is in the menu, else the first in the menu", () => {
    const options = getBuildingOptions({ "100 N Main St": "a", "200 S Oak Ave": "b" });
    assert.equal(getPreferredBuilding(options, ["200 S Oak Ave", "100 N Main St"]), "200 S Oak Ave");
    assert.equal(getPreferredBuilding(options, ["900 E Gone St", "100 N Main St"]), "100 N Main St");
    assert.equal(getPreferredBuilding(options, []), "100 N Main St");
    assert.equal(getPreferredBuilding([], ["100 N Main St"]), "");
  });
});

describe("Portfolio ids", () => {
  it("uses neutral ids", () => {
    assert.deepEqual(
      portfolioOptions.map((option) => option.id),
      ["main", "other"]
    );
  });

  it("reads the old id as the main company", () => {
    assert.equal(normalizePortfolioId("continuum"), "main");
    assert.equal(normalizePortfolioId("main"), "main");
    assert.equal(normalizePortfolioId("other"), "other");
    assert.equal(normalizePortfolioId("unknown"), null);
    assert.equal(normalizePortfolioId(undefined), null);
  });

  it("keeps old saved records and old pages working", () => {
    const record = parseSubmissionRecord({
      id: "abc",
      createdAt: "2026-10-01T00:00:00Z",
      building: "100 N Main St",
      issue: "heat",
      status: "open",
      stage: "A",
      language: "en",
      portfolio: "continuum",
      startDate: "2026-10-01",
      reportDate: "2026-10-01",
      reportCount: 1,
      simpleEnglish: true,
      zone: "",
      issueDetails: {},
    });
    assert.equal(record?.portfolio, "main");

    const result = validateSubmissionInput({
      building: "100 N Main St",
      issue: "heat",
      stage: "A",
      language: "en",
      portfolio: "continuum",
      startDate: "2026-10-01",
      reportDate: "2026-10-01",
      reportCount: 1,
      simpleEnglish: true,
      zone: "",
      issueDetails: {},
    });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.portfolio, "main");
    }
  });
});

const listSourceFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listSourceFiles(path) : [path];
  });

describe("No deployment details in the app code", () => {
  it("names no management company id in src", () => {
    for (const file of listSourceFiles("src")) {
      const text = readFileSync(file, "utf8");
      if (file.endsWith("portfolioOptions.ts")) {
        continue;
      }
      assert.ok(!/["']continuum["']/i.test(text), `${file} still has the old company id`);
    }
  });
});
