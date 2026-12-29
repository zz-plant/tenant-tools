/*
 * Reads a typed street address and compares it with the City's tables. The result holds only
 * letters, digits, spaces, "-" and "'", so it is safe inside a query to the City's site.
 */

export type StreetAddress = {
  number: number;
  /** N, S, E or W. */
  direction: string;
  /** The street name alone, in capitals: "ALBION", "63RD", "AVENUE O". */
  name: string;
  /** "AVE", "ST", or "" for a street with none, like Broadway. */
  type: string;
};

export type TypedAddress = {
  number: number;
  direction: string | null;
  name: string;
  type: string | null;
};

export type AddressProblem = "no-number" | "no-street";

const directions: Record<string, string> = { N: "N", NORTH: "N", S: "S", SOUTH: "S", E: "E", EAST: "E", W: "W", WEST: "W" };

export const streetTypes: Record<string, string> = {
  AVENUE: "AVE", AVE: "AVE", AV: "AVE",
  BOULEVARD: "BLVD", BLVD: "BLVD",
  COURT: "CT", CT: "CT",
  DRIVE: "DR", DR: "DR",
  HIGHWAY: "HWY", HWY: "HWY",
  LANE: "LN", LN: "LN",
  PARKWAY: "PKWY", PKWY: "PKWY",
  PLACE: "PL", PL: "PL",
  PLAZA: "PLZ", PLZ: "PLZ",
  ROAD: "RD", RD: "RD",
  ROW: "ROW",
  SQUARE: "SQ", SQ: "SQ",
  STREET: "ST", ST: "ST", STR: "ST",
  TERRACE: "TER", TER: "TER",
  WAY: "WAY",
};

/** "63" and "63RD" are the same street. The City writes "63RD". */
const withOrdinal = (word: string) => {
  if (!/^\d+$/.test(word)) {
    return word;
  }
  const value = Number(word);
  const suffix = [11, 12, 13].includes(value % 100) ? "TH" : (["TH", "ST", "ND", "RD"][value % 10] ?? "TH");
  return `${value}${suffix}`;
};

/** "Albion 1435" and "Apt 2, 1435 W Albion" hold a whole address in another order. Puts the number first. */
const numberFirst = (text: string) => {
  const whole = text.replace(/^(?:APT|APARTMENT|UNIT|STE|SUITE|FL|FLOOR|RM|ROOM)\s+\S+\s+(?=\d)/, "");
  const last = /^([A-Z].*?[A-Z.]) (\d{1,5})$/.exec(whole);
  // "W 63" and "Avenue 5" may be a street with no building number yet.
  return last && !/^(?:[NSEW]|NORTH|SOUTH|EAST|WEST|AVENUE)$/.test(last[1]) ? `${last[2]} ${last[1]}` : whole;
};

/** Reads "1435 W. Albion Avenue, Apt 2, Chicago IL 60626". The apartment is dropped. */
export const parseAddress = (input: string): { ok: true; address: TypedAddress } | { ok: false; problem: AddressProblem } => {
  const lines = input.toUpperCase().replace(/[’`]/g, "'").split(/[,\n]/).map((line) => line.trim()).filter(Boolean);
  // "Apt 2, 1435 W Albion Ave" starts with the apartment. Every other address starts with the street.
  const street = lines.find((line) => !/^(?:APT|APARTMENT|UNIT|STE|SUITE|FL|FLOOR|RM|ROOM)\b\.?\s*\S+$/.test(line)) ?? "";
  const text = numberFirst(street
    .replace(/#.*$/, "")
    .replace(/[^A-Z0-9'\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s(?:APT|APARTMENT|UNIT|STE|SUITE|FL|FLOOR|RM|ROOM|BSMT|BASEMENT)\b.*$/, "")
    .replace(/\s(?:CHICAGO\s+(?:IL|ILLINOIS)|IL|ILLINOIS)(?:\s+\d{5}(?:-\d{4})?)?$/, "")
    .replace(/(\s(?:AVENUE|AVE|STREET|ST|BLVD|BOULEVARD|DR|DRIVE|PL|PLACE|RD|ROAD|CT|COURT|PKWY|PARKWAY|TER|TERRACE))\s+CHICAGO$/, "$1"));
  // "1435-1441 W Albion" and "1435A W Albion" both start at 1435.
  const numberMatch = /^(\d{1,5})(?:-\d{1,5}|[A-Z])?\s+(.+)$/.exec(text);
  if (!numberMatch) {
    return { ok: false, problem: /^\d/.test(text) ? "no-street" : "no-number" };
  }
  let words = numberMatch[2].split(" ");
  let direction: string | null = null;
  // In "1856 North Ave" North is the street, so a direction needs a street name after it.
  if (directions[words[0]] && words.length > 1 && !(words.length === 2 && streetTypes[words[1]])) {
    direction = directions[words[0]];
    words = words.slice(1);
  }
  // A bare number at the end is an apartment: "2400 W Wabansia Ave 411".
  while (words.length > 1 && /^\d+[A-Z]?$/.test(words[words.length - 1])) {
    words = words.slice(0, -1);
  }
  let type: string | null = null;
  const last = words[words.length - 1];
  if (words.length > 1 && streetTypes[last]) {
    type = streetTypes[last];
    words = words.slice(0, -1);
  }
  if (words[0] === "SAINT") {
    words[0] = "ST";
  }
  const name = words.length === 1 ? withOrdinal(words[0]) : words.join(" ");
  if (!name) {
    return { ok: false, problem: "no-street" };
  }
  return { ok: true, address: { number: Number(numberMatch[1]), direction, name, type } };
};

/** Every way the City's tables may write one street name. */
export const nameVariants = (name: string, aliases: readonly (readonly string[])[]) => {
  const row = aliases.find((names) => names.includes(name));
  const names = new Set([name, ...(row ?? [])]);
  // Some tables write "MC VICKER" for McVicker.
  for (const entry of [...names]) {
    if (/^MC ?[A-Z]{3,}/.test(entry)) {
      names.add(entry.replace(/^MC ?/, "MC"));
      names.add(entry.replace(/^MC ?/, "MC "));
    }
  }
  return [...names];
};

/** Two addresses for one place, even when the tables spell the street differently. */
export const addressKey = ({ number, direction, name, type }: StreetAddress, aliases: readonly (readonly string[])[]) => {
  const first = aliases.find((names) => names.includes(name))?.[0] ?? name;
  // 63rd St and 63rd Pl are different streets. For named streets the tables often disagree on the type.
  return [number, direction, first.replaceAll(" ", ""), /^\d/.test(name) ? type : ""].join("|");
};

/** "1435 W ALBION AVE" -> "1435 W Albion Ave" */
export const formatAddress = ({ number, direction, name, type }: StreetAddress) => {
  const words = `${name} ${type}`.trim().split(/\s+/).map((word) =>
    /^\d/.test(word) ? word.toLowerCase() : word.replace(/^MC(?=[A-Z]{3,})/, "Mc").replace(/^(Mc|)([A-Z])([A-Z']*)$/, (_, mc: string, first: string, rest: string) => `${mc}${first}${rest.toLowerCase()}`)
  );
  return [number, direction, ...words].filter((part) => part !== "").join(" ");
};
