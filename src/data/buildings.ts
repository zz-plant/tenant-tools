import { validateBuildingId } from "../lib/validation";

export type BuildingStatus = "available";

export type BuildingOption = {
  id: string;
  status: BuildingStatus;
};

const maxDefaultBuildings = 20;

/**
 * Reads the DEFAULT_BUILDINGS setting: building ids separated by commas or new lines.
 * The first one is the building the notice builder picks first. Ids that fail the building id check are skipped.
 */
export const parseDefaultBuildings = (value: unknown): string[] => {
  if (typeof value !== "string") {
    return [];
  }
  const ids: string[] = [];
  value.split(/[\n,]/).forEach((entry) => {
    const result = validateBuildingId(entry);
    if (result.ok && !ids.includes(result.building)) {
      ids.push(result.building);
    }
  });
  return ids.slice(0, maxDefaultBuildings);
};

const compareBuildingOptions = (a: BuildingOption, b: BuildingOption) => {
  return a.id.localeCompare(b.id);
};

type BuildingMenuOptions = {
  /** Buildings a steward keeps out of the public menu. */
  unlisted?: string[];
  /** Buildings this device's key opens. They show even when unlisted. "*" opens every building. */
  residentBuildings?: string[];
  /** Buildings from the DEFAULT_BUILDINGS setting. */
  defaultBuildings?: string[];
};

export const getBuildingOptions = (buildingKeys: Record<string, string> = {}, menu: BuildingMenuOptions = {}) => {
  const unlisted = new Set(menu.unlisted ?? []);
  const opened = new Set(menu.residentBuildings ?? []);
  const isShown = (id: string) => !unlisted.has(id) || opened.has(id) || opened.has("*");
  const keyedIds = Object.keys(buildingKeys);

  // With no keys at all, show the buildings from the setting. When every keyed building is unlisted, the menu stays empty.
  const baseIds = keyedIds.length > 0 ? keyedIds.filter(isShown) : (menu.defaultBuildings ?? []);

  return Array.from(new Set(baseIds))
    .map<BuildingOption>((id) => ({ id, status: "available" }))
    .sort(compareBuildingOptions);
};

/** The building the notice builder picks first: the first setting building that is in the menu, else the first one in the menu. */
export const getPreferredBuilding = (buildingOptions: BuildingOption[], defaultBuildings: string[] = []) => {
  const inMenu = new Set(buildingOptions.map((option) => option.id));
  return defaultBuildings.find((id) => inMenu.has(id)) ?? buildingOptions[0]?.id ?? "";
};
