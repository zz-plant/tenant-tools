import { helpResourceGroups } from "../../data/helpResources";
import { city } from "../../cities";
import heat from "../../data/rules/chicago/heat.json";
import lockoutHelp from "../../data/rules/chicago/lockout_help.json";
import provisions from "../../data/rules/chicago/rlto_provisions.json";
import summary from "../../data/rules/chicago/rlto_summary.json";
import depositRates from "../../data/rules/chicago/security_deposit_interest_rates.json";
import eviction from "../../data/rules/cook/eviction_enforcement.json";
import proposals from "../../data/rules/proposals.json";

/** A page the site sends residents to, or a page a rule comes from. */
export type WatchedPage = {
  url: string;
  title: string;
  /** True for official rule pages: a change in the text may mean a rule changed. Others are checked as links only. */
  watchText: boolean;
};

/** News and advocacy pages change for other reasons, so only the publishers of the rules count. */
const isOfficial = (url: string) => {
  const { hostname } = new URL(url);
  return city.rights.officialHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
};

type Source = { title: string; url: string };

/** Every page once. A rule source wins over a plain link to the same page. */
export const listWatchedPages = (): WatchedPage[] => {
  const ruleSources = [
    ...[heat, provisions, summary, depositRates, eviction, lockoutHelp].flatMap((data) => (data as { sources: Source[] }).sources),
    ...(proposals as { proposals: Array<{ sources: Source[] }> }).proposals.flatMap((proposal) => proposal.sources),
  ].map(({ title, url }) => ({ title, url, watchText: isOfficial(url) }));
  const links = [
    ...helpResourceGroups.flatMap((group) => group.items.map((item) => ({ title: item.name, url: item.url }))),
    { title: "Find your alderperson", url: city.officials.lookupUrl },
    { title: "311 website", url: city.service311.portalUrl },
    { title: "Check a 311 request", url: city.service311.checkRequestUrl },
    { title: "RLTO summary in Spanish", url: city.rights.summaryEsUrl },
  ].map((link) => ({ ...link, watchText: false }));
  const pages = new Map<string, WatchedPage>();
  for (const page of [...ruleSources, ...links]) {
    if (!pages.has(page.url)) {
      pages.set(page.url, page);
    }
  }
  return [...pages.values()];
};
