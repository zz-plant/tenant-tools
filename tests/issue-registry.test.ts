import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { allIssues, fieldDefinitions, issueFieldMap, issueOptions, issueShortLabels } from "../src/data/noticeData";
import { rentCreditIssues } from "../src/components/noticeBuilder/constants";
import { canvassIssueIds } from "../src/lib/canvass";

const root = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const icons = read("src/components/noticeBuilder/issueIcons.tsx");
const baseCss = read("src/styles/base.css");
const componentsCss = read("src/styles/components.css");
const issueFiles = readdirSync(join(root, "src/data/notice/issues")).filter((name) => name.endsWith(".ts"));

describe("issue registry", () => {
  it("has one file for each problem type, and every file is listed", () => {
    assert.equal(issueFiles.length, allIssues.length);
    assert.equal(new Set(allIssues.map((issue) => issue.id)).size, allIssues.length);
  });

  it("gives every problem type a short label, known fields and all three notices", () => {
    allIssues.forEach((issue) => {
      assert.ok(issue.shortLabel.trim(), issue.id);
      issue.fields.forEach((field) => assert.ok(field in fieldDefinitions, `${issue.id}: ${field}`));
      (["A", "B", "C"] as const).forEach((stage) => {
        assert.ok(issue.notices[stage]?.en, `${issue.id} notice ${stage}`);
        assert.ok(issue.simple[stage], `${issue.id} simple ${stage}`);
      });
    });
  });

  it("gives every problem type an icon and a color in light and dark mode", () => {
    allIssues.forEach(({ id }) => {
      const key = /^[a-z]+$/.test(id) ? `  ${id}: (` : `  "${id}": (`;
      assert.ok(icons.includes(key), `icon for ${id}`);
      assert.equal(baseCss.split(`--issue-${id}:`).length - 1, 2, `light and dark color for ${id}`);
      assert.ok(componentsCss.includes(`[data-issue="${id}"] { --issue: var(--issue-${id}); }`), `data-issue rule for ${id}`);
    });
  });

  it("builds the same lists the site used before the registry", () => {
    assert.deepEqual(
      issueOptions.map((issue) => issue.id),
      ["heat", "leak", "pests", "entry", "common", "access", "trash", "parking", "city-work", "damage", "no-timeline", "building"]
    );
    // The problem menu adds the two problems of one household, with a lockout first.
    assert.deepEqual(allIssues.map((issue) => issue.id), ["lockout", ...issueOptions.map((issue) => issue.id), "deposit"]);
    assert.deepEqual(issueShortLabels, {
      heat: "Heat",
      leak: "Water leak",
      pests: "Pests",
      entry: "Entry",
      common: "Elevator / common areas",
      access: "Doors / fobs",
      trash: "Trash",
      parking: "Parking",
      "city-work": "City work",
      damage: "Damage",
      "no-timeline": "No repair date",
      building: "Building-wide",
      deposit: "Deposit",
      lockout: "Lockout",
    });
    assert.deepEqual(issueFieldMap, {
      heat: ["temp", "time"],
      leak: ["location", "attachment"],
      pests: ["pestType", "attachment"],
      entry: ["eventDate", "eventDates", "attachment"],
      common: ["commonArea", "attachment"],
      access: ["accessItem", "attachment"],
      trash: ["trashChange", "attachment"],
      parking: ["reason", "attachment"],
      "city-work": ["cannotUse", "attachment"],
      damage: ["damagedItem", "attachment"],
      "no-timeline": [],
      deposit: ["moveOutDate"],
      lockout: ["lockoutAction", "eventDate", "attachment"],
      building: ["issueDescription", "attachment"],
    });
    assert.deepEqual([...rentCreditIssues].sort(), ["city-work", "common", "parking", "trash"]);
    assert.deepEqual(canvassIssueIds, ["heat", "leak", "pests", "entry", "common"]);
  });
});
