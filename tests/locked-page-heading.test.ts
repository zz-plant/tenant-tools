import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// A locked page shows only the key panel, so the panel's title must be the
// page's h1 unless the page renders its own h1 outside the locked branch.
const PAGES_WITH_OWN_H1 = new Set(["buildings/[id].astro"]);

const pagesDir = join(import.meta.dirname, "..", "src", "pages");

const astroFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return astroFiles(path);
    return name.endsWith(".astro") ? [path] : [];
  });

test("every page that can render locked gives its key panel an h1", () => {
  const missing = astroFiles(pagesDir)
    .map((path) => ({ path, rel: path.slice(pagesDir.length + 1), source: readFileSync(path, "utf8") }))
    .filter(({ rel, source }) => source.includes("<AccessKeyPanel") && !PAGES_WITH_OWN_H1.has(rel))
    .filter(({ source }) => !/<AccessKeyPanel\s[^>]*titleAs="h1"/.test(source))
    .map(({ rel }) => rel);
  assert.deepEqual(missing, []);
});
