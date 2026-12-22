import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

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

const holds = readFileSync(".github/CODEOWNERS", "utf8")
  .split("\n")
  .map((line) => line.replace(/#.*$/, "").trim())
  .filter(Boolean)
  .map((line) => {
    const [pattern, ...owners] = line.split(/\s+/);
    return { pattern, owners };
  });

/** The part of CODEOWNERS syntax this repo uses: rooted paths, `*` in one segment, and folders ending in "/". */
const matches = (pattern: string, path: string) => {
  const body = pattern
    .slice(1)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^/]*");
  return new RegExp(pattern.endsWith("/") ? `^${body}` : `^${body}$`).test(path);
};

const isHeld = (path: string) => holds.some(({ pattern }) => matches(pattern, path));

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
      assert.ok(files.some((path) => matches(pattern, path)), `${pattern} matches no file`);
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

  it("asks for the owner on held paths only, and lets one person merge them", () => {
    const ruleset = read("2-held-paths-need-the-owner.json");
    const review = ruleset.rules.find((rule) => rule.type === "pull_request")?.parameters;
    // 0 approvals for other files. GitHub does not let an author approve their own pull request,
    // so the owner merges a held one with "bypass rules". The tests ruleset still applies then.
    assert.equal(review?.required_approving_review_count, 0);
    assert.equal(review?.require_code_owner_review, true);
    assert.deepEqual(ruleset.bypass_actors.map((actor) => actor.bypass_mode), ["pull_request"]);
  });

  it("uses no GitHub Actions minutes", () => {
    assert.ok(!existsSync(".github/workflows") || readdirSync(".github/workflows").length === 0);
  });
});
