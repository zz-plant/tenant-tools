import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isSitemapPage, robotsTxt, serializeStructuredData, websiteStructuredData } from "../src/lib/seo";

const site = "https://tenants.kanav.net";
const root = join(import.meta.dirname, "..");
const pagesDir = join(root, "src", "pages");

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

/** "kit.astro" is "/kit", "index.astro" is "/", "buildings/[id]/311.astro" is "/buildings/x/311". */
const routeOf = (rel: string) => {
  const path = rel.replace(/\.astro$/, "").replace(/\[[^\]]+\]/g, "x").replace(/(^|\/)index$/, "");
  return `/${path}`;
};

describe("sitemap", () => {
  it("lists the public pages", () => {
    ["/", "/rights", "/kit"].forEach((path) => assert.equal(isSitemapPage(`${site}${path}`), true, path));
  });

  it("leaves out every page that always sends noindex", () => {
    // The sitemap integration drops 404 itself. GatedPage always sends noindex.
    const noindexRoutes = pages
      .filter(({ rel, source }) => rel !== "404.astro" && (source.includes("noindex={true}") || source.includes("<GatedPage")))
      .map(({ rel }) => routeOf(rel));
    assert.ok(noindexRoutes.includes("/steward"));
    assert.ok(noindexRoutes.includes("/buildings/x"));
    noindexRoutes.forEach((path) => {
      assert.equal(isSitemapPage(`${site}${path}`), false, path);
      assert.equal(isSitemapPage(`${site}${path}/`), false, `${path}/`);
    });
  });

  it("does not drop a public page whose name starts like a private one", () => {
    assert.equal(isSitemapPage(`${site}/stewardship`), true);
  });
});

describe("page addresses", () => {
  it("uses one form: no trailing slash in the config or the canonical tags", () => {
    assert.match(readFileSync(join(root, "astro.config.mjs"), "utf8"), /trailingSlash: "never"/);
    const canonicalPaths = pages.flatMap(({ source }) =>
      [...source.matchAll(/canonicalPath(?:=|: )(?:"([^"]+)"|\{?`([^`]+)`\}?)/g)].map((match) => match[1] ?? match[2])
    );
    assert.ok(canonicalPaths.length >= 10);
    canonicalPaths.forEach((path) => assert.ok(path === "/" || !path.endsWith("/"), path));
  });
});

describe("robots.txt", () => {
  it("names the sitemap at the site's own address", () => {
    assert.equal(robotsTxt(site), "User-agent: *\nAllow: /\n\nSitemap: https://tenants.kanav.net/sitemap-index.xml\n");
    assert.ok(robotsTxt("https://ledger.example.org/").includes("Sitemap: https://ledger.example.org/sitemap-index.xml"));
  });
});

describe("structured data", () => {
  it("states only the site's name and address", () => {
    assert.deepEqual(websiteStructuredData(site), {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Tenant Tools",
      url: "https://tenants.kanav.net/",
    });
  });

  it("is on the home page only", () => {
    const withData = pages.filter(({ source }) => source.includes("structuredData=")).map(({ rel }) => rel);
    assert.deepEqual(withData, ["index.astro"]);
  });

  it("cannot close its script tag", () => {
    const text = serializeStructuredData({ name: "</script><script>alert(1)</script>" });
    assert.ok(!text.includes("<"));
    assert.deepEqual(JSON.parse(text), { name: "</script><script>alert(1)</script>" });
  });
});
