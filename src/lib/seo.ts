/*
 * Search-engine files: the sitemap filter, robots.txt, and the home page's structured data.
 * astro.config.mjs imports this file, so it must not import anything else.
 */

/** Paths whose pages send "noindex" (see SeoHead). They stay out of the sitemap. */
export const noindexPaths: readonly string[] = ["/steward", "/buildings", "/submissions"];

/** True when a page belongs in the sitemap. `pageUrl` is a full URL, as @astrojs/sitemap gives it. */
export const isSitemapPage = (pageUrl: string) => {
  const path = new URL(pageUrl).pathname.replace(/\/+$/, "");
  return !noindexPaths.some((blocked) => path === blocked || path.startsWith(`${blocked}/`));
};

/** robots.txt: crawlers may read the site, and the sitemap is at the site's own address. */
export const robotsTxt = (siteUrl: string | URL) =>
  ["User-agent: *", "Allow: /", "", `Sitemap: ${new URL("/sitemap-index.xml", siteUrl).toString()}`, ""].join("\n");

/** schema.org WebSite for the home page. It states only the name and address the page shows. */
export const websiteStructuredData = (siteUrl: string | URL) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Tenant Tools",
  url: new URL("/", siteUrl).toString(),
});

/** JSON for a script tag. "<" is escaped so the text cannot close the tag. */
export const serializeStructuredData = (data: Record<string, unknown>) => JSON.stringify(data).replace(/</g, "\\u003c");
