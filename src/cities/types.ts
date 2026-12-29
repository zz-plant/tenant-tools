/*
 * A city pack holds what changes from one city to the next: the 311 service and its request
 * names, where to look up the local elected office, and the help lines. Everything else in
 * Tenant Tools reads these from the active pack, so a second city adds a folder here instead
 * of editing pages. Law data (src/data/rules/<city>) and letter wording are not in the pack yet.
 */

export type Issue311Guidance = {
  /** The city's own 311 request name, so residents can find it online, in the app or by phone. */
  category: string;
  /** What a resident can say to 311. A fact in [BRACKETS] that nobody gave is left out with the word before it. */
  script: string;
  nextStep: string;
};

/** The city's open data site (Socrata) and the tables the City records page reads (src/lib/cityRecords). */
/** One building whose addresses the city's data does not join. Someone checked it in the permits. */
export type LinkedBuilding = {
  /** Spelled as in the city's street list. */
  streets: ReadonlyArray<{ direction: string; name: string; type: string; numbers: readonly number[] }>;
  /** One or two sentences for the page. No owner and no company. */
  why: string;
  /** The permit to build what stands there now. The date is YYYY-MM-DD. */
  permit: { id: string; date: string };
};

export type CityOpenData = {
  /** Site address with no trailing slash. */
  siteUrl: string;
  /** Short name for links, like "data.cityofchicago.org". */
  siteLabel: string;
  /** Words the city requires on any page that uses its data, exactly as it wrote them. */
  disclaimer: string;
  termsUrl: string;
  /** Table ids. */
  tables: {
    violations: string;
    requests311: string;
    hearings: string;
    permits: string;
    streets: string;
    buildingOutlines: string;
  };
  /** The value of `owner_department` on 311 requests that go to the buildings department. */
  buildingsDepartment: string;
  /** Names the city uses for one street. Its tables do not agree with each other. */
  streetAliases: readonly (readonly string[])[];
  linkedBuildings: readonly LinkedBuilding[];
  /** The city's short violation names in plain words, keyed by `violation_description`. */
  violationWords: Readonly<Record<string, string>>;
  /** The same names sorted by subject, in the order the page lists the subjects. */
  violationTopics: ReadonlyArray<{ topic: string; names: readonly string[] }>;
  /** The subject for a name that is in no list. */
  otherTopic: string;
};

export type CityPack = {
  id: string;
  name: string;
  /** Open Civic Data division id. */
  ocdId: string;
  service311: {
    /** Phone number residents dial, as shown and as used in tel: links. */
    phone: string;
    portalUrl: string;
    /** Short name of the portal for button text, like "311.chicago.gov". */
    portalLabel: string;
    /** Page where residents look up a 311 request they already made. */
    checkRequestUrl: string;
    appName: string;
    /** Problem types that have 311 guidance, keyed by issue id. */
    guidance: Record<string, Issue311Guidance>;
  };
  officials: {
    /** Name of the local elected office, like "alderperson". */
    title: string;
    /** Page where residents find their district and elected official. */
    lookupUrl: string;
  };
  rights: {
    /** A Spanish summary of the local tenant law, if the city publishes one. */
    summaryEsUrl?: string;
    /** Sites that publish the rules themselves. The upkeep run compares their text (src/lib/upkeep). */
    officialHosts: readonly string[];
  };
  openData: CityOpenData;
};
