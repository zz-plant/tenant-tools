export const zoneOptions = [
  { id: "common_area", label: "Common area" },
  { id: "hallway", label: "Hallway or stairwell" },
  { id: "unit_interior", label: "Inside unit" },
  { id: "entry", label: "Entry or lobby" },
  { id: "unknown", label: "Not sure" },
] as const;

export type ZoneId = (typeof zoneOptions)[number]["id"];
