/*
 * Street suggestions while a resident types an address.
 *
 * The page reads the City's whole street list once and matches it here, in the browser. So no
 * half-typed address goes anywhere, and a suggestion shows as fast as the resident types.
 */
import { nameVariants, parseAddress, streetTypes, type StreetAddress } from "./address";

export type StreetRange = { direction: string; name: string; type: string; low: number; high: number };

/** Common street types first, so "63rd St" is above "63rd Pl". */
const typeOrder = ["ST", "AVE", "BLVD", "DR", "RD"];
const typeRank = (type: string) => {
  const rank = typeOrder.indexOf(type);
  return rank === -1 ? typeOrder.length : rank;
};

const letters = (value: string) => value.replace(/[^A-Z0-9]/g, "");

/** How many letters to add, drop, or change to turn one word into the other. */
export const editDistance = (a: string, b: string) => {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[b.length];
};

/** True when the address adds to what was typed and changes nothing, so it can be used without asking. */
export const completes = (input: string, { direction, type }: StreetAddress) => {
  const parsed = parseAddress(input);
  return parsed.ok && (!parsed.address.direction || parsed.address.direction === direction) && (!parsed.address.type || parsed.address.type === type);
};

/**
 * Addresses that fit what is typed so far, the best match first. It needs the building number and
 * at least two letters of the street (or one digit, as in "820 W 6"), so the list stays short.
 */
export const suggestAddresses = (
  input: string,
  streets: readonly StreetRange[],
  aliases: readonly (readonly string[])[],
  max = 5
): StreetAddress[] => {
  const parsed = parseAddress(input);
  if (!parsed.ok) {
    return [];
  }
  const { number, direction, name, type } = parsed.address;
  // "1435 W Albion A" is on its way to "Ave". The last word may still be part of the type.
  const words = name.split(" ");
  const tail = words.length > 1 ? words[words.length - 1] : "";
  const isTypeStart = tail !== "" && Object.keys(streetTypes).some((word) => word.startsWith(tail));
  // The parser writes "63" as "63RD". While typing, "6" can still become 63rd or 67th.
  const typedDigits = /\b(\d+)\s*$/.exec(input.trim())?.[1];
  const starts = new Set(
    [typedDigits && /^\d/.test(name) ? typedDigits : name, ...(isTypeStart && !type ? [words.slice(0, -1).join(" ")] : [])]
      .flatMap((start) => nameVariants(start, aliases))
      .map(letters)
      .filter((start) => start.length >= 2 || /^\d$/.test(start))
  );
  // In "1856 north a" North is the street, not the direction.
  const asName = /\b(NORTH|SOUTH|EAST|WEST)\b/.exec(input.toUpperCase())?.[1];
  if (starts.size === 0 && !asName) {
    return [];
  }
  const inRange = streets.filter((street) => number >= street.low && number <= street.high);
  const find = (fits: (street: StreetRange, plain: string) => boolean) =>
    inRange.flatMap((street) => {
      const plain = letters(street.name);
      return fits(street, plain) ? [{ street, whole: starts.has(plain) || starts.has(plain.replace(/(ST|ND|RD|TH)$/, "")) }] : [];
    });
  const sameSide = (street: StreetRange) => !direction || direction === street.direction;
  const begins = (plain: string) => [...starts].some((start) => plain.startsWith(start));
  // A misspelled name still finds its street: "Wabansa" is one letter from "Wabansia".
  const nearly = (plain: string) => [...starts].some((start) => start.length >= 5 && !/^\d/.test(start) && editDistance(start, plain.slice(0, start.length)) === 1);
  // Each try is looser than the one before it.
  const tries = [
    (street: StreetRange, plain: string) => sameSide(street) && (!type || type === street.type) && begins(plain),
    (street: StreetRange, plain: string) => sameSide(street) && begins(plain),
    (_street: StreetRange, plain: string) => asName !== undefined && plain.startsWith(asName),
    (_street: StreetRange, plain: string) => begins(plain),
    (_street: StreetRange, plain: string) => nearly(plain),
  ];
  const scored = tries.reduce<ReturnType<typeof find>>((found, fits) => (found.length > 0 ? found : find(fits)), []);
  return scored
    .sort((a, b) =>
      Number(b.whole) - Number(a.whole) ||
      a.street.name.localeCompare(b.street.name, "en", { numeric: true }) ||
      typeRank(a.street.type) - typeRank(b.street.type) ||
      a.street.direction.localeCompare(b.street.direction))
    .slice(0, max)
    .map(({ street }) => ({ number, direction: street.direction, name: street.name, type: street.type }));
};
