import type { APIRoute } from "astro";
import { robotsTxt } from "../lib/seo";

// Built once as a file. The sitemap address follows SITE_URL, like canonical links do.
export const prerender = true;

export const GET: APIRoute = ({ site, url }) =>
  new Response(robotsTxt(site ?? url.origin), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
