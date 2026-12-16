export type BuildingStatus = "available";

export type BuildingOption = {
  id: string;
  status: BuildingStatus;
};

export const defaultBuildingOptions: BuildingOption[] = [
  { id: "2353 W Wabansia", status: "available" },
  { id: "2400 W Wabansia", status: "available" },
];

const compareBuildingOptions = (a: BuildingOption, b: BuildingOption) => {
  return a.id.localeCompare(b.id);
};

type BuildingMenuOptions = {
  /** Buildings a steward keeps out of the public menu. */
  unlisted?: string[];
  /** Buildings this device's key opens. They show even when unlisted. "*" opens every building. */
  residentBuildings?: string[];
};

export const getBuildingOptions = (buildingKeys: Record<string, string> = {}, menu: BuildingMenuOptions = {}) => {
  const unlisted = new Set(menu.unlisted ?? []);
  const opened = new Set(menu.residentBuildings ?? []);
  const isShown = (id: string) => !unlisted.has(id) || opened.has(id) || opened.has("*");
  const keyedOptions = Object.keys(buildingKeys)
    .filter(isShown)
    .map<BuildingOption>((id) => ({
      id,
      status: "available",
    }));

  // With no keys at all, show the built-in list. When every keyed building is unlisted, the menu stays empty.
  const baseOptions = Object.keys(buildingKeys).length > 0 ? [...keyedOptions] : defaultBuildingOptions;

  const uniqueById = new Map<string, BuildingOption>();
  baseOptions.forEach((option) => {
    if (!uniqueById.has(option.id) || option.status === "available") {
      uniqueById.set(option.id, option);
    }
  });

  return Array.from(uniqueById.values()).sort(compareBuildingOptions);
};
