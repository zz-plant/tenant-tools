/*
 * Finds one building in the City's open data and reads its records.
 *
 * It runs in the resident's browser, so the address goes from the browser to the City's site and
 * never to this one. It asks for named columns only. Never ask for the inspector's comments (they
 * can name an apartment or a person), the inspector's id, the respondents at a hearing, or the
 * contacts on a permit (they name owners). tests/city-records.test.ts checks this.
 *
 * The City can file one building under several addresses. Four things find them:
 * 1. `property_group` on a violation joins the addresses of one property.
 * 2. A building outline has an address range, such as 1435 to 1441.
 * 3. `linkedBuildings` in the city pack lists buildings that someone checked in the City's permits.
 * 4. If none of these joins two addresses, `nearby` lists other addresses a few steps away that have
 *    violations. The page asks the resident, because a neighbor's building can be just as close.
 */
import type { CityOpenData, LinkedBuilding } from "../../cities/types";
import { addressKey, nameVariants, type StreetAddress, type TypedAddress } from "./address";
import { editDistance, type StreetRange } from "./suggest";

export type CityFetch = (url: string, init?: RequestInit) => Promise<Response>;

export type LookupContext = {
  data: CityOpenData;
  fetch: CityFetch;
};

export class CityDataError extends Error {}

const TIMEOUT_MS = 20_000;
const RETRY_MS = 1_500;
/** Far above any real building. If a table reaches it, the page says that records are missing. */
export const ROW_LIMIT = 5_000;
/** Of the City's own two-street properties, about 9 in 10 have both addresses this close. */
export const NEARBY_METERS = 60;
const NEARBY_MAX = 6;
/** An outline with a longer range than this covers a block, not a building. */
const MAX_OUTLINE_NUMBERS = 40;

type Row = Record<string, string | undefined>;

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
const list = (values: Iterable<string | number>) => [...new Set(values)].map((value) => quote(String(value))).join(",");

export const tableUrl = (data: CityOpenData, table: keyof CityOpenData["tables"], query: string) =>
  `${data.siteUrl}/resource/${data.tables[table]}.json?${new URLSearchParams({ $query: query })}`;

const readRows = async ({ data, fetch }: LookupContext, table: keyof CityOpenData["tables"], query: string): Promise<Row[]> => {
  const url = tableUrl(data, table, query);
  for (let attempt = 1; ; attempt += 1) {
    let status = 0;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.ok) {
        return (await response.json()) as Row[];
      }
      status = response.status;
    } catch {
      // A dropped connection is tried again, like a busy answer.
    }
    if (attempt >= 2 || (status >= 400 && status < 500 && status !== 429)) {
      throw new CityDataError(`${table} ${status || "no answer"}`);
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
};

const text = (value: string | undefined) => (value ?? "").trim();
const point = (row: Row | undefined) =>
  row?.latitude && row.longitude ? { latitude: Number(row.latitude), longitude: Number(row.longitude) } : null;

/* ---------- 1. Which street ---------- */

export type StreetMatch =
  | { kind: "one"; address: StreetAddress }
  /** More than one street fits, like "W 63rd St" and "W 63rd Pl". */
  | { kind: "choose"; choices: StreetAddress[] }
  | { kind: "none"; similar: StreetAddress[] };

const streetColumns = "direction, street, suffix, min(min_address) as low, max(max_address) as high";
/** Ramps, service roads, and expressways have no homes. */
const noHomes = new Set(["ER", "XR", "SR", "EXPY", "TOLL"]);

/** Every street in the city, about 28 KB over the network. The suggestions use it (suggest.ts). */
export const readStreets = async (context: LookupContext): Promise<StreetRange[]> =>
  (await readRows(context, "streets", `select ${streetColumns} group by direction, street, suffix limit ${ROW_LIMIT}`))
    .filter((row) => text(row.direction) && text(row.street) && !noHomes.has(text(row.suffix)))
    .map((row) => ({ direction: text(row.direction), name: text(row.street), type: text(row.suffix), low: Number(row.low), high: Number(row.high) }));

export const findStreet = async (context: LookupContext, typed: TypedAddress): Promise<StreetMatch> => {
  const { data } = context;
  const read = async (where: string) => {
    const rows = await readRows(context, "streets", `select ${streetColumns} where ${where} group by direction, street, suffix limit 60`);
    return rows
      .filter((row) => !noHomes.has(text(row.suffix)))
      .map((row) => ({
        address: { number: typed.number, direction: text(row.direction), name: text(row.street), type: text(row.suffix) },
        inRange: Number(row.low) <= typed.number && typed.number <= Number(row.high),
      }));
  };
  const streets = await read(`street in(${list(nameVariants(typed.name, data.streetAliases))})`);
  if (streets.length === 0) {
    const start = typed.name.slice(0, 4);
    const similar = start.length >= 3 ? await read(`starts_with(street, ${quote(start)})`) : [];
    const close = similar
      .filter(({ inRange }) => inRange)
      .map(({ address }) => address)
      .sort((a, b) => editDistance(a.name, typed.name) - editDistance(b.name, typed.name));
    return { kind: "none", similar: close.slice(0, NEARBY_MAX) };
  }
  // Each step narrows the list only if something is left. A wrong "Ave" must not hide the street.
  const narrow = (entries: typeof streets, keep: (entry: (typeof streets)[number]) => boolean) => {
    const kept = entries.filter(keep);
    return kept.length > 0 ? kept : entries;
  };
  let left = narrow(streets, ({ inRange }) => inRange);
  if (typed.direction) {
    left = narrow(left, ({ address }) => address.direction === typed.direction);
  }
  if (typed.type) {
    left = narrow(left, ({ address }) => address.type === typed.type);
  }
  if (left.length > 1 || (typed.direction && left[0].address.direction !== typed.direction)) {
    return { kind: "choose", choices: left.slice(0, 8).map(({ address }) => address) };
  }
  return { kind: "one", address: left[0].address };
};

/* ---------- 2. Which addresses ---------- */

export type FoundBecause = "typed" | "added" | "linked" | "property" | "outline";

export type BuildingAddress = { address: StreetAddress; because: FoundBecause };

export type NearbyBuilding = {
  addresses: StreetAddress[];
  records: number;
  meters: number;
};

export type Building = {
  addresses: BuildingAddress[];
  propertyGroups: string[];
  /** Set when the city pack lists this building. */
  linked: LinkedBuilding | null;
  nearby: NearbyBuilding[];
  /** False when the City gave no map point for the address, so nearby addresses were not checked. */
  nearbyChecked: boolean;
};

type Columns = { number: string; direction: string; name: string };
const recordColumns: Columns = { number: "street_number", direction: "street_direction", name: "street_name" };

const addressesWhere = (
  addresses: StreetAddress[],
  data: CityOpenData,
  names: (address: StreetAddress) => string[] = ({ name }) => nameVariants(name, data.streetAliases)
) => {
  const streets = new Map<string, { address: StreetAddress; numbers: number[] }>();
  for (const address of addresses) {
    const key = addressKey({ ...address, number: 0 }, data.streetAliases);
    const street = streets.get(key) ?? { address, numbers: [] };
    street.numbers.push(address.number);
    streets.set(key, street);
  }
  const { number, direction, name } = recordColumns;
  return [...streets.values()]
    .map(({ address, numbers }) =>
      `(${direction} = ${quote(address.direction)} and ${name} in(${list(names(address))}) and ${number} in(${list(numbers)}))`)
    .join(" or ");
};

const rowAddress = (row: Row): StreetAddress => ({
  number: Number(row.street_number),
  direction: text(row.street_direction),
  name: text(row.street_name),
  type: text(row.street_type),
});

const metersBetween = (a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) =>
  Math.hypot((a.latitude - b.latitude) * 111_200, (a.longitude - b.longitude) * 111_200 * Math.cos((a.latitude * Math.PI) / 180));

const groupedColumns = "property_group, street_number, street_direction, street_name, street_type";

export const linkedAddresses = ({ streets }: LinkedBuilding): StreetAddress[] =>
  streets.flatMap(({ numbers, ...street }) => numbers.map((number) => ({ number, ...street })));

/** `seeds`: the typed address first, then any address the resident added. */
export const findBuilding = async (context: LookupContext, seeds: StreetAddress[]): Promise<Building> => {
  const { data } = context;
  const { streetAliases } = data;
  const found = new Map<string, BuildingAddress>();
  const add = (address: StreetAddress, because: FoundBecause) => {
    const key = addressKey(address, streetAliases);
    if (!found.has(key)) {
      found.set(key, { address, because });
    }
  };
  const has = (address: StreetAddress) => found.has(addressKey(address, streetAliases));
  seeds.forEach((address, index) => add(address, index === 0 ? "typed" : "added"));
  const linked = data.linkedBuildings.find((building) => linkedAddresses(building).some(has)) ?? null;
  if (linked) {
    linkedAddresses(linked).forEach((address) => add(address, "linked"));
  }

  const outlineWhere = seeds
    .map((address) =>
      `(st_name1 in(${list(nameVariants(address.name, streetAliases))}) and pre_dir1 = ${quote(address.direction)}` +
      ` and f_add1 <= ${address.number} and t_add1 >= ${address.number})`)
    .join(" or ");
  const [outlines, seedPoints] = await Promise.all([
    // An outline only adds addresses. Without it the page still works, so a failure here is not an error.
    readRows(context, "buildingOutlines", `select f_add1, t_add1, pre_dir1, st_name1, st_type1 where bldg_statu = 'ACTIVE' and (${outlineWhere}) limit 50`).catch(() => []),
    readRows(context, "requests311", `select street_number, latitude, longitude where (${addressesWhere(seeds, data)}) and latitude is not null limit 20`).catch(() => []),
  ]);
  for (const outline of outlines) {
    const low = Number(outline.f_add1);
    const high = Number(outline.t_add1);
    const seed = seeds.find((address) =>
      low <= address.number && address.number <= high && low % 2 === address.number % 2 &&
      nameVariants(address.name, streetAliases).includes(text(outline.st_name1)) &&
      (!/^\d/.test(address.name) || address.type === text(outline.st_type1)));
    if (!seed || (high - low) / 2 >= MAX_OUTLINE_NUMBERS) {
      continue;
    }
    // Odd and even numbers are on opposite sides of the street.
    for (let number = low; number <= high; number += 2) {
      add({ ...seed, number }, "outline");
    }
  }

  const own = (
    await readRows(
      context,
      "violations",
      `select ${groupedColumns}, avg(latitude) as latitude, avg(longitude) as longitude where ${addressesWhere([...found.values()].map(({ address }) => address), data)} group by ${groupedColumns} limit 500`
    )
  ).filter((row) => has(rowAddress(row)));
  const propertyGroups = [...new Set(own.map((row) => text(row.property_group)).filter((group) => /^\d+$/.test(group)))];
  const joined = propertyGroups.length === 0
    ? []
    : await readRows(
        context,
        "violations",
        `select ${groupedColumns}, avg(latitude) as latitude, avg(longitude) as longitude where property_group in(${propertyGroups.join(",")}) group by ${groupedColumns} limit 500`
      );
  joined.forEach((row) => add(rowAddress(row), "property"));

  const seedKeys = new Set(seeds.map((address) => addressKey(address, streetAliases)));
  const origins = [
    ...own.filter((row) => seedKeys.has(addressKey(rowAddress(row), streetAliases))).map(point),
    ...seeds.map((address) => point(seedPoints.find((row) => Number(row.street_number) === address.number))),
  ].filter((origin) => origin !== null).slice(0, 4);
  if (origins.length === 0) {
    return { addresses: [...found.values()], propertyGroups, linked, nearby: [], nearbyChecked: false };
  }

  const circles = origins.map(({ latitude, longitude }) => `within_circle(location, ${latitude}, ${longitude}, ${NEARBY_METERS})`).join(" or ");
  let close: Row[];
  try {
    close = await readRows(
      context,
      "violations",
      `select ${groupedColumns}, avg(latitude) as latitude, avg(longitude) as longitude, count(*) as records where ${circles} group by ${groupedColumns} limit 500`
    );
  } catch {
    return { addresses: [...found.values()], propertyGroups, linked, nearby: [], nearbyChecked: false };
  }
  const streetsHere = new Set([...found.values()].map(({ address }) => addressKey({ ...address, number: 0 }, streetAliases)));
  const nearby = new Map<string, NearbyBuilding & { otherStreet: boolean }>();
  for (const row of close) {
    const group = text(row.property_group);
    const address = rowAddress(row);
    const at = point(row);
    if (propertyGroups.includes(group) || has(address) || !at) {
      continue;
    }
    const meters = Math.min(...origins.map((origin) => metersBetween(origin, at)));
    const otherStreet = !streetsHere.has(addressKey({ ...address, number: 0 }, streetAliases));
    const sameSide = address.number % 2 === seeds[0].number % 2;
    // On the same street, a neighbor's house number is a different building unless nothing is filed here.
    if (!otherStreet && (propertyGroups.length > 0 || !sameSide)) {
      continue;
    }
    const entry = nearby.get(group) ?? { addresses: [], records: 0, meters, otherStreet };
    entry.addresses.push(address);
    entry.records += Number(row.records);
    entry.meters = Math.min(entry.meters, meters);
    entry.otherStreet ||= otherStreet;
    nearby.set(group, entry);
  }
  return {
    addresses: [...found.values()],
    propertyGroups,
    linked,
    nearby: [...nearby.values()]
      .sort((a, b) => Number(b.otherStreet) - Number(a.otherStreet) || a.meters - b.meters)
      .slice(0, NEARBY_MAX)
      .map(({ addresses, records, meters }) => ({
        addresses: addresses.sort((a, b) => a.name.localeCompare(b.name) || a.number - b.number),
        records,
        meters: Math.round(meters),
      })),
    nearbyChecked: true,
  };
};

/* ---------- 3. The records ---------- */

export const violationColumns =
  "id, violation_date, violation_status, violation_description, inspection_number, inspection_status, inspection_category, street_number, street_direction, street_name, street_type";
export const requestColumns =
  "sr_number, sr_type, status, created_date, closed_date, duplicate, street_number, street_direction, street_name, street_type";
export const hearingColumns =
  "docket_number, hearing_date, violation_date, case_disposition, street_number, street_direction, street_name, street_type";
export const permitColumns = "permit_, permit_type, issue_date, street_number, street_direction, street_name";

/** `null` means the City's site did not answer for that table. It is not zero. */
export type CityRows = {
  violations: Row[];
  requests: Row[] | null;
  hearings: Row[] | null;
  permits: Row[] | null;
};

export const readRecords = async (context: LookupContext, building: Building): Promise<CityRows> => {
  const { data } = context;
  const addresses = building.addresses.map(({ address }) => address);
  const here = addressesWhere(addresses, data);
  const known = new Set(addresses.map((address) => addressKey(address, data.streetAliases)));
  const atBuilding = (row: Row) => known.has(addressKey(rowAddress(row), data.streetAliases));
  const orNull = (rows: Promise<Row[]>) => rows.catch(() => null);
  const inProperty = building.propertyGroups.length > 0 ? ` or property_group in(${building.propertyGroups.join(",")})` : "";
  // Permits keep the street type inside the name: "WESTERN AVE".
  const permitNames = ({ name, type }: StreetAddress) =>
    nameVariants(name, data.streetAliases).flatMap((variant) =>
      type ? (/^\d/.test(name) ? [`${variant} ${type}`] : [`${variant} ${type}`, variant]) : [variant]
    );

  const [violations, requests, hearings, permits] = await Promise.all([
    readRows(context, "violations", `select ${violationColumns} where ${here}${inProperty} order by violation_date desc, id limit ${ROW_LIMIT}`),
    orNull(readRows(context, "requests311", `select ${requestColumns} where owner_department = ${quote(data.buildingsDepartment)} and (${here}) order by created_date desc limit ${ROW_LIMIT}`)),
    orNull(readRows(context, "hearings", `select ${hearingColumns} where ${here} order by hearing_date desc limit ${ROW_LIMIT}`)),
    orNull(readRows(context, "permits", `select ${permitColumns} where ${addressesWhere(addresses, data, permitNames)} order by issue_date desc limit ${ROW_LIMIT}`)),
  ]);
  return {
    violations: violations.filter(atBuilding),
    requests: requests?.filter(atBuilding) ?? null,
    hearings: hearings?.filter(atBuilding) ?? null,
    permits,
  };
};
