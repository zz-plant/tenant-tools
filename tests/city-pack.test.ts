import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { city } from "../src/cities";
import { allIssues } from "../src/data/noticeData";

const root = join(import.meta.dirname, "..");

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

describe("city pack", () => {
  it("has every part filled in", () => {
    assert.ok(city.id);
    assert.ok(city.name);
    assert.match(city.ocdId, /^ocd-division\//);
    assert.match(city.service311.portalUrl, /^https:\/\//);
    assert.match(city.service311.checkRequestUrl, /^https:\/\//);
    assert.ok(city.service311.portalLabel);
    assert.ok(city.service311.phone);
    assert.match(city.officials.lookupUrl, /^https:\/\//);
    assert.ok(city.officials.title);
  });

  it("only has 311 guidance for problem types that exist", () => {
    const ids = new Set(allIssues.map((issue) => issue.id));
    for (const [id, guidance] of Object.entries(city.service311.guidance)) {
      assert.ok(ids.has(id), `${id} is not a problem type`);
      assert.ok(guidance.category && guidance.script && guidance.nextStep, id);
    }
  });

  it("keeps city web addresses in the pack", () => {
    const outside = walk(join(root, "src")).filter(
      (path) =>
        !path.startsWith(join(root, "src", "cities")) &&
        !path.startsWith(join(root, "src", "data", "rules")) &&
        /\.(ts|tsx|astro)$/.test(path) &&
        /chicago\.gov/.test(readFileSync(path, "utf8")),
    );
    assert.deepEqual(outside, []);
  });
});
