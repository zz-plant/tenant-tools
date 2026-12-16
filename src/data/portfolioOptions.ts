export const portfolioOptions = [
  {
    id: "main",
    label: "Main management company",
    description: "Buildings with the main management and maintenance contacts.",
  },
  {
    id: "other",
    label: "Other company",
    description: "Buildings with different management or maintenance contacts.",
  },
] as const;

export type PortfolioId = (typeof portfolioOptions)[number]["id"];

/** Ids used by older saved records and older pages. They still read and save as the current id. */
const legacyPortfolioIds: Record<string, PortfolioId> = {
  continuum: "main",
};

const portfolioIdSet = new Set<string>(portfolioOptions.map((option) => option.id));

/** Returns the current portfolio id for a value, or null when the value is not a portfolio id. */
export const normalizePortfolioId = (value: unknown): PortfolioId | null => {
  if (typeof value !== "string") {
    return null;
  }
  if (portfolioIdSet.has(value)) {
    return value as PortfolioId;
  }
  return legacyPortfolioIds[value] ?? null;
};
