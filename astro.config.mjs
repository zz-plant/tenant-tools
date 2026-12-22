import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { isSitemapPage } from "./src/lib/seo.ts";

const site = process.env.SITE_URL?.trim() || "https://tenants.kanav.net";

export default defineConfig({
  site,
  // Page addresses have no trailing slash: links, canonical tags, and the sitemap all use "/rights".
  // "/rights/" redirects there.
  trailingSlash: "never",
  compressHTML: true,
  output: "server",
  // The app does not use Astro sessions. Without this, the Cloudflare adapter expects a `SESSION`
  // KV binding that does not exist.
  session: false,
  // No page uses astro:assets, so no image service runs (and no sharp warning at build time).
  adapter: cloudflare({ imageService: "passthrough" }),
  vite: {
    define: {
      // The daily upkeep run compares this with GitHub's main branch (src/lib/upkeep/mainBranch.ts).
      "import.meta.env.RELEASE_COMMIT": JSON.stringify(process.env.WORKERS_CI_COMMIT_SHA ?? ""),
    },
  },
  integrations: [
    react(),
    // Pages that send "noindex" (steward and key-gated pages) stay out of the sitemap.
    sitemap({ filter: isSitemapPage }),
  ],
});
