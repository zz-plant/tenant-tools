/** English sources for page text that can be translated. Keys are used by the translation catalogs. */
export const rightsStrings = {
  "rights.title": "Chicago tenant rules: short guide",
  "rights.intro": "This guide is general information and is not legal advice. Rules can change, so check the sources listed with each rule.",
  "rights.date": "Date: {date}",
  "rights.print": "Print or save as PDF",
  "rights.back": "Back to notice builder",
  "rights.section.rlto": "Chicago tenant rules (RLTO)",
  "rights.section.reference": "Heat, deposits, and evictions",
  "rights.starting": "Starting {date}:",
  "help.title": "Where to get help",
  "help.intro": "This list is general information and is not legal advice. Tenant Tools does not share your data with these groups.",
  "help.last_checked": "Last checked: {date}",
} as const;

export type RightsStringKey = keyof typeof rightsStrings;

/** English sources for notice builder text that can be translated. */
export const noticeBuilderStrings = {
  "builder.notice_not_reviewed": "A reviewed translation of this notice is not available yet. This notice is in English.",
} as const;

/** Languages the rights page can show once translations are reviewed. */
export const rightsLanguages = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
] as const;
