/** Street addresses from a text box, one on each line. Blank lines and repeats (case and spaces ignored) are dropped. */
export const parseBuildingLines = (value: string) => {
  const seen = new Set<string>();
  return value
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter((line) => {
      const folded = line.toLowerCase();
      if (!line || seen.has(folded)) {
        return false;
      }
      seen.add(folded);
      return true;
    });
};

/** Same address, ignoring case and extra spaces. */
export const foldBuildingId = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
