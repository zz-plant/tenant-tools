import type { CityOpenData } from "../types";
import { linkedBuildings } from "./linkedAddresses";
import { otherTopic, violationTopics } from "./violationTopics";
import { violationWords } from "./violationWords";

/*
 * Chicago's open data site. Building Violations has a `property_group` number that joins the
 * addresses of one property. Building Footprints has the address range of each outline, but is
 * missing many newer buildings. Neither one covers every building, so linkedAddresses.ts lists the
 * ones someone checked by hand, and the page also asks.
 */
export const openData = {
  siteUrl: "https://data.cityofchicago.org",
  siteLabel: "data.cityofchicago.org",
  // Required word for word by the City's Data Terms of Use (read Dec 25, 2026). Do not edit or shorten it.
  disclaimer:
    "This site provides applications using data that has been modified for use from its original source, www.cityofchicago.org, the official website of the City of Chicago. The City of Chicago makes no claims as to the content, accuracy, timeliness, or completeness of any of the data provided at this site. The data provided at this site is subject to change at any time. It is understood that the data provided at this site is being used at one’s own risk.",
  termsUrl: "https://www.chicago.gov/city/en/narr/foia/data_disclaimer.html",
  tables: {
    violations: "22u3-xenr",
    requests311: "v6vf-nfxy",
    hearings: "awqx-tuwv",
    permits: "ydr8-5enu",
    streets: "i6bp-fvbx",
    buildingOutlines: "syp8-uezg",
  },
  buildingsDepartment: "DOB - Buildings",
  // The first name in each row is the one in the City's street list.
  streetAliases: [
    ["DR MARTIN LUTHER KING JR", "DR MARTIN L KING JR", "MARTIN LUTHER KING JR", "MARTIN LUTHER KING", "MARTIN L KING", "KING", "MLK", "DR KING"],
    ["LAKE SHORE", "DUSABLE LAKE SHORE", "JEAN BAPTISTE POINTE DUSABLE LAKE SHORE", "LSD"],
    ["CONGRESS", "IDA B WELLS"],
    ["LA SALLE", "LASALLE"],
    ["LE MOYNE", "LEMOYNE"],
    ["LA CROSSE", "LACROSSE"],
    ["MONT CLARE", "MONTCLARE"],
  ],
  linkedBuildings,
  violationWords,
  violationTopics,
  otherTopic,
} satisfies CityOpenData;
