import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { matchesHold, readHolds } from "../scripts/hold-check.mts";

/*
 * Pull requests merge by themselves once the tests pass, except where .github/CODEOWNERS holds
 * them for the owner. These tests keep that list true as files move and new ones are added.
 */

const root = process.cwd();
const skipped = new Set(["node_modules", "dist", ".git", ".astro", ".wrangler"]);

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skipped.has(entry.name)) {
      return [];
    }
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [relative(root, path)];
  });

const files = filesUnder(root);
const sourceFiles = files.filter((path) => path.startsWith("src/") && /\.(astro|ts|tsx)$/.test(path));

const holds = readHolds(readFileSync(".github/CODEOWNERS", "utf8"));

const isHeld = (path: string) => holds.some(({ pattern }) => matchesHold(pattern, path));

const unheldFilesWith = (sign: RegExp, allowed: string[] = []) =>
  sourceFiles.filter((path) => sign.test(readFileSync(path, "utf8")) && !isHeld(path) && !allowed.includes(path));

describe("paths held for the owner", () => {
  it("gives every held path an owner, and every held path exists", () => {
    assert.ok(holds.length > 0);
    for (const { pattern, owners } of holds) {
      assert.ok(pattern.startsWith("/"), `${pattern} must start with "/"`);
      // GitHub does not support these in CODEOWNERS.
      assert.doesNotMatch(pattern, /[![\]]/, pattern);
      assert.ok(owners.length > 0 && owners.every((owner) => /^@[\w-]+$/.test(owner)), `${pattern} needs an owner`);
      assert.ok(files.some((path) => matchesHold(pattern, path)), `${pattern} matches no file`);
    }
  });

  it("holds every file that reads or checks a key", () => {
    // These two only name the settings: the type list, and the home page passing them to the building menu.
    const allowed = ["src/env.d.ts", "src/pages/index.astro"];
    assert.deepEqual(
      unheldFilesWith(/BUILDING_KEYS_JSON|BUILDING_ACCESS_KEY|STEWARD_KEY|EVIDENCE_SIGNING_KEY|KEY_REGISTRY|RESIDENT_KEY_COOKIE/, allowed),
      []
    );
  });

  it("holds every file that deletes stored data, and every API route", () => {
    assert.deepEqual(unheldFilesWith(/\b(?:kv|bucket|SUBMISSIONS_KV|EVIDENCE_BUCKET)\??\.delete\(/), []);
    assert.deepEqual(files.filter((path) => path.startsWith("src/pages/api/") && !isHeld(path)), []);
  });

  it("holds every file that writes a message for someone to send", () => {
    assert.deepEqual(unheldFilesWith(/wa\.me|whatsapp:|mailto:|sms:|navigator\.share|clipboard\.writeText/), []);
  });

  it("holds the rules data, and the files that decide what merges", () => {
    for (const path of [
      "src/data/rules/chicago/heat.json",
      "src/data/notice/issues/lockout.ts",
      "src/pages/buildings/[id]/letter.astro",
      ".github/CODEOWNERS",
      ".github/rulesets/1-tests-must-pass.json",
      "scripts/hold-check.mts",
      "package.json",
      "wrangler.jsonc",
      "AGENTS.md",
    ]) {
      assert.ok(isHeld(path), path);
    }
    // Ordinary work is not held.
    for (const path of ["src/styles/layout.css", "src/components/StreetSign.astro", "README.md", "CHANGELOG.md"]) {
      assert.ok(!isHeld(path), path);
    }
  });
});

describe("GitHub rulesets", () => {
  type Ruleset = {
    enforcement: string;
    bypass_actors: Array<{ bypass_mode: string }>;
    rules: Array<{ type: string; parameters?: Record<string, unknown> }>;
  };
  const read = (name: string) => JSON.parse(readFileSync(`.github/rulesets/${name}`, "utf8")) as Ruleset;

  it("requires the Cloudflare check for this Worker, with no way around it", () => {
    const { name } = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "")) as { name: string };
    const ruleset = read("1-tests-must-pass.json");
    assert.equal(ruleset.enforcement, "active");
    assert.deepEqual(ruleset.bypass_actors, []);
    const checks = ruleset.rules.find((rule) => rule.type === "required_status_checks")?.parameters;
    assert.deepEqual(checks?.required_status_checks, [{ context: `Workers Builds: ${name}`, integration_id: 85455 }]);
  });

  it("needs the hold check, and lets one person merge a held pull request", () => {
    const ruleset = read("2-held-paths-need-the-owner.json");
    assert.equal(ruleset.enforcement, "active");
    const checks = ruleset.rules.find((rule) => rule.type === "required_status_checks")?.parameters;
    assert.deepEqual(checks?.required_status_checks, [{ context: "Workers Builds: tenant-tools-hold", integration_id: 85455 }]);
    // The hold cannot rest on reviews. GitHub does not ask an owner to review their own pull request.
    const review = ruleset.rules.find((rule) => rule.type === "pull_request")?.parameters;
    assert.equal(review?.required_approving_review_count, 0);
    assert.equal(review?.require_code_owner_review, false);
    // The owner merges a held one with "Bypass requirements". The tests ruleset still applies then.
    assert.deepEqual(ruleset.bypass_actors.map((actor) => actor.bypass_mode), ["pull_request"]);
  });

  it("uses no GitHub Actions minutes", () => {
    assert.ok(!existsSync(".github/workflows") || readdirSync(".github/workflows").length === 0);
  });
});
