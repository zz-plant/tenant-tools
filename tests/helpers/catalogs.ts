import { getCatalog } from "../../src/lib/i18n/translate";

/**
 * Runs `run` as if no translation has been reviewed yet, then restores the saved catalogs.
 * Tests about unreviewed text use this, so they still pass after a reviewer's work is imported.
 */
export const withNothingReviewed = (run: () => void) => {
  const saved = ["es", "hi", "pl"].flatMap((lang) => getCatalog(lang) ?? []);
  const before = saved.map((catalog) => catalog.entries);
  saved.forEach((catalog) => {
    catalog.entries = Object.fromEntries(
      Object.entries(catalog.entries).map(([key, entry]) => [key, { ...entry, status: "draft" as const }])
    );
  });
  try {
    run();
  } finally {
    saved.forEach((catalog, index) => {
      catalog.entries = before[index];
    });
  }
};
