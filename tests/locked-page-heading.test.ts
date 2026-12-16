import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// A locked page shows only the key panel, so the panel's title must be the
// page's h1 unless the page renders its own h1 outside the locked branch.
const PAGES_WITH_OWN_H1 = new Set(["buildings/[id].astro"]);

const srcDir = join(import.meta.dirname, "..", "src");
const pagesDir = join(srcDir, "pages");
const layoutSource = readFileSync(join(srcDir, "layouts", "GatedPage.astro"), "utf8");

const astroFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return astroFiles(path);
    return name.endsWith(".astro") ? [path] : [];
  });

const pages = astroFiles(pagesDir).map((path) => ({
  rel: path.slice(pagesDir.length + 1),
  source: readFileSync(path, "utf8"),
}));

test("every page that can render locked gives its key panel an h1", () => {
  const missing = pages
    .filter(({ rel, source }) => source.includes("<AccessKeyPanel") && !PAGES_WITH_OWN_H1.has(rel))
    .filter(({ source }) => !/<AccessKeyPanel\s[^>]*titleAs="h1"/.test(source))
    .map(({ rel }) => rel);
  assert.deepEqual(missing, []);
});

test("the gated layout gives the key panel an h1 for resident and steward pages", () => {
  const matches = layoutSource.match(/titleAs: "h1"/g) ?? [];
  assert.equal(matches.length, 2);
});

test("only pages with their own h1 change the key panel heading", () => {
  const changed = pages
    .filter(({ source }) => source.includes("<GatedPage") && /titleAs:\s*"h[2-6]"/.test(source))
    .map(({ rel }) => rel);
  assert.deepEqual(changed.filter((rel) => !PAGES_WITH_OWN_H1.has(rel)), []);
});

test("key-protected pages use the gated layout, not their own key check", () => {
  const gated = pages.filter(
    ({ rel }) => rel.startsWith("buildings/") || rel.startsWith("steward") || rel === "submissions/[id].astro"
  );
  assert.ok(gated.length >= 10);
  const wrong = gated
    .filter(({ source }) => !source.includes("<GatedPage") || source.includes("<AccessKeyPanel"))
    .map(({ rel }) => rel);
  assert.deepEqual(wrong, []);
});
