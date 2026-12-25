import type { LinkedBuilding } from "../types";

/*
 * Buildings that the City files under addresses its data does not join.
 *
 * Add one only after checking it in the City's permits. List only addresses that have a City or
 * County record. Say on the page why they are one building, and never name an owner or a company.
 * `permit` is the new-construction permit. Records from before it are about an earlier building.
 */
export const linkedBuildings: readonly LinkedBuilding[] = [
  {
    // Permit 100906990 gives the range as 1700-08 N Western Ave.
    streets: [
      { direction: "W", name: "WABANSIA", type: "AVE", numbers: [2400] },
      { direction: "N", name: "WESTERN", type: "AVE", numbers: [1700, 1702, 1704, 1706, 1708] },
    ],
    why: "It is one corner building. Its apartments use 2400 W Wabansia Ave, and the City files its permits and violations under 1700 N Western Ave.",
    permit: { id: "100793021", date: "2019-07-08" },
  },
  {
    // The County gives the parcels on permits 100684339 and 100780013 the address 2353 W Wabansia Ave.
    streets: [
      { direction: "W", name: "WABANSIA", type: "AVE", numbers: [2353] },
      { direction: "N", name: "WESTERN", type: "AVE", numbers: [1667, 1675] },
    ],
    why: "It is one corner building. The County lists it at 2353 W Wabansia Ave, and the City files its permits and violations under 1667 N Western Ave.",
    permit: { id: "100684339", date: "2017-09-11" },
  },
  {
    // Permits 101079748 (802 W Adams St) and 101079747 (132 S Halsted St) have the same parcels as 100955888.
    streets: [
      { direction: "W", name: "ADAMS", type: "ST", numbers: [802, 812] },
      { direction: "S", name: "HALSTED", type: "ST", numbers: [130, 132, 136, 138] },
    ],
    why: "It is one corner building. Its building permit lists both 812 W Adams St and 136 S Halsted St.",
    permit: { id: "100955888", date: "2022-05-19" },
  },
];
