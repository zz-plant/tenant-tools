import type { CityPack } from "../types";
import { openData } from "./openData";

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
      "A common next step is to request an inspection. Have your dates and photos ready.",
  },
  leak: {
    category: "Building Violation",
    script: "Water has been leaking at [LOCATION] since [START DATE].",
    nextStep:
      "A common next step is to request an inspection. Have your dates and photos ready.",
  },
  pests: {
    category: "Building Violation (for rats outside, use Rodent Baiting/Rat Complaint)",
    script: "I have seen pests since [START DATE] and the problem is still happening.",
    nextStep:
      "A common next step is to request an inspection. Have your dates and photos ready.",
  },
  entry: {
    category: "No 311 request type yet. Tell 311 the landlord came in without notice.",
    script: "Someone entered without notice on [DATE].",
    nextStep:
      "A common next step is a City follow-up. Have your dates and earlier notices ready.",
  },
  common: {
    category: "Building Violation",
    script: "There has been a problem in a common area since [START DATE].",
    nextStep:
      "A common next step is to request an inspection. Have your dates and photos ready.",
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
    officialHosts: ["chicago.gov", "amlegal.com", "ilga.gov", "cookcountysheriffil.gov", "usgovcloudapi.net"],
  },
  openData,
} satisfies CityPack;
