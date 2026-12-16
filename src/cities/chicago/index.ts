import type { CityPack } from "../types";

/*
 * `category` is the City's own 311 request name, so residents can find it on 311.chicago.gov,
 * the CHI311 app, or tell the 311 operator. Building Violation, Rodent Baiting/Rat Complaint and
 * Buildings - Plumbing Violation are request names in the City's 311 open data
 * (data.cityofchicago.org, dataset v6vf-nfxy). Heat requests are not in that data; the City asks
 * for a heat request, not Building Violation. Landlord entry has no 311 request type yet.
 */
const guidance = {
  heat: {
    category: "No heat request (not Building Violation)",
    script: "The heat has not been warm enough since [START DATE].",
    nextStep:
      "A common next step is to request an inspection. Missing dates or photos can make timing unclear.",
  },
  leak: {
    category: "Building Violation",
    script: "There is ongoing water leaking at [LOCATION] since [START DATE].",
    nextStep:
      "A common next step is to request an inspection. Missing dates or photos can make timing unclear.",
  },
  pests: {
    category: "Building Violation (for rats outside, use Rodent Baiting/Rat Complaint)",
    script: "I have seen pests since [START DATE] and the problem is still happening.",
    nextStep:
      "A common next step is to request an inspection. Missing dates or photos can make timing unclear.",
  },
  entry: {
    category: "No 311 request type yet. Tell 311 the landlord came in without notice.",
    script: "Someone entered without notice on [DATE].",
    nextStep:
      "A common next step is a city follow-up. Missing dates or prior notices can leave gaps.",
  },
  common: {
    category: "Building Violation",
    script: "There is a common area problem since [START DATE].",
    nextStep:
      "A common next step is to request an inspection. Missing dates or photos can make timing unclear.",
  },
} satisfies CityPack["service311"]["guidance"];

export const chicago = {
  id: "chicago",
  name: "Chicago",
  ocdId: "ocd-division/country:us/state:il/place:chicago",
  service311: {
    phone: "311",
    portalUrl: "https://311.chicago.gov",
    portalLabel: "311.chicago.gov",
    checkRequestUrl: "https://311.chicago.gov/s/",
    appName: "CHI311",
    guidance,
  },
  officials: {
    title: "alderperson",
    lookupUrl: "https://www.chicago.gov/city/en/about/wards.html",
  },
  rights: {
    summaryEsUrl: "https://www.chicago.gov/content/dam/city/depts/doh/RLTO/RLTO%20Summary_2023_ES-US.pdf",
  },
} satisfies CityPack;
