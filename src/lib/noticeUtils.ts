export const formatIssueLabel = (label: string) => label.replace(/^[^a-zA-Z0-9]+\s*/, "");

export const fillTemplate = (template: string, values: Record<string, string>) => {
  let text = template;
  Object.entries(values).forEach(([key, value]) => {
    text = text.replaceAll(`[${key}]`, value);
  });
  return text;
};

/** Fills a 311 script. A fact nobody gave is left out: "Someone entered without notice." */
export const fill311Script = (script: string, facts: { startDate: string; location: string; eventDate: string }) =>
  (
    [
      ["since", "START DATE", facts.startDate],
      ["at", "LOCATION", facts.location],
      ["on", "DATE", facts.eventDate],
    ] as const
  ).reduce((text, [word, placeholder, value]) => {
    const fact = value.trim();
    return fact ? text.replace(`[${placeholder}]`, () => fact) : text.replace(` ${word} [${placeholder}]`, "");
  }, script);

/** Days after the start date when each notice step unlocks (AGENTS.md §6.1). */
export const noticeUnlockDays = { followUp: 3, finalReminder: 6 } as const;

export const getVisibleUnlockableSteps = <T extends { unlocked: boolean }>(steps: T[]): T[] => {
  const firstLockedIndex = steps.findIndex((step) => !step.unlocked);
  if (firstLockedIndex < 0) {
    return steps;
  }

  return [...steps.slice(0, firstLockedIndex), steps[firstLockedIndex]];
};
