import { fieldDefinitions, issue311Guidance } from "../../data/noticeData";
import type { IssueOption, NextStepDefinition } from "../../data/notice/types";
import { getRuleCardsForIssue } from "../../data/rules";
import { addDays, formatCalendarDate, formatDate, formatTimelineDate, getCurrentTime } from "../../lib/dateUtils";
import { fill311Script, fillTemplate, noticeUnlockDays } from "../../lib/noticeUtils";
import { noticeBuilderStrings } from "../../data/i18n/strings";
import { createTranslator, resolveNoticeTemplate } from "../../lib/i18n/translate";
import { parseAddress } from "../../lib/cityRecords/address";
import { detectSensitiveContent } from "../../lib/validation";

/*
 * Pure logic for the notice builder. No React here, so every function can be unit tested.
 */

export const initialFormState = {
  building: "",
  zone: "",
  issue: "",
  stage: "A",
  exportStatus: "open",
  language: "en",
  portfolio: "main",
  simpleEnglish: true,
  autoDates: true,
  startDate: "",
  firstMessageDate: "",
  /** "I don't know the exact date". The notice then leaves the date out. */
  firstMessageDateUnknown: false,
  eventDateUnknown: false,
  today: "",
  time: "",
  temp: "",
  eventDate: "",
  eventDates: "",
  eventDateTime: "",
  moveOutDate: "",
  pestType: "",
  commonArea: "",
  lockoutAction: "",
  location: "",
  issueDescription: "",
  cannotUse: "",
  reason: "",
  trashChange: "",
  accessItem: "",
  damagedItem: "",
  /** Optional lease quote. Kept in the notice only; never saved to the shared record. */
  leaseSection: "",
  leaseQuote: "",
  leaseChecked: false,
  attachment: "",
  ticketDate: "",
  ticketNumber: "",
};

export type FormState = typeof initialFormState;
export type IssueFieldKey = keyof typeof fieldDefinitions;

export const createInitialFormState = (now: Date = new Date(), initialBuilding: string = ""): FormState => {
  const formatted = formatDate(now);
  return {
    ...initialFormState,
    building: initialBuilding,
    today: formatted,
    startDate: formatted,
    time: getCurrentTime(now),
  };
};

export type NoticeTemplateChoice = {
  template: string;
  /** Language of `template`: the chosen language, or "en" when the English notice is shown. */
  language: string;
  simpleEnglish: boolean;
  /** The resident chose another language, but it has no reviewed translation of this notice. */
  withheld: boolean;
};

/**
 * Template for the chosen issue, stage, and language. Another language is used only with a
 * reviewed translation (AGENTS.md §14, lib/i18n/translate.ts). Otherwise the English notice is
 * used, in Very simple English when that option is on.
 */
export const chooseNoticeTemplate = (state: FormState, issue: IssueOption): NoticeTemplateChoice => {
  const translated = resolveNoticeTemplate(issue.id, state.stage, state.language, issue.notices[state.stage]?.en);
  if (translated) {
    return { template: translated, language: state.language, simpleEnglish: false, withheld: false };
  }
  const withheld = state.language !== "en";
  if (state.simpleEnglish) {
    const template = issue.simple[state.stage as keyof IssueOption["simple"]] || issue.simple.A;
    return { template, language: "en", simpleEnglish: true, withheld };
  }
  return { template: issue.notices[state.stage]?.en || issue.notices.A.en, language: "en", simpleEnglish: false, withheld };
};

/** Languages other than English that have a reviewed translation of this notice. */
export const getAvailableLanguages = (state: FormState, issue: IssueOption | undefined): string[] =>
  issue
    ? ["es", "hi", "pl"].filter((language) => resolveNoticeTemplate(issue.id, state.stage, language, issue.notices[state.stage]?.en) !== null)
    : [];

const languageLabels = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
  { id: "hi", label: "हिंदी" },
  { id: "pl", label: "Polski" },
] as const;

/** Choices for the notice language. Empty when this notice has no reviewed translation, so no choice is shown. */
export const getLanguageOptions = (state: FormState, issue: IssueOption | undefined) => {
  const available = getAvailableLanguages(state, issue);
  return available.length > 0 ? languageLabels.filter(({ id }) => id === "en" || available.includes(id)) : [];
};

/** Note shown when `withheld` is true. In the chosen language only when the note itself is reviewed. */
export const getWithheldNoticeNote = (language: string) => {
  const translator = createTranslator(language);
  const key = "builder.notice_not_reviewed";
  const text = translator.t(key, noticeBuilderStrings[key]);
  return { text, lang: translator.stats().shown > 0 ? language : "en" };
};

type NoticeFact = {
  field: Exclude<keyof FormState, `${string}Unknown`>;
  question: string;
  unknownField?: "eventDateUnknown" | "firstMessageDateUnknown";
};

/** Asked before a notice can be sent, by the placeholder the answer goes into. */
const noticeFacts: Record<string, NoticeFact> = {
  "START DATE": { field: "startDate", question: "When did this problem start?" },
  DATE: { field: "eventDate", question: "What day did this happen?", unknownField: "eventDateUnknown" },
  DATES: { field: "eventDates", question: "What days did this happen?", unknownField: "eventDateUnknown" },
  "DATE OF FIRST MESSAGE": {
    field: "firstMessageDate",
    question: "When did you first message management about this?",
    unknownField: "firstMessageDateUnknown",
  },
  "MOVE-OUT DATE": { field: "moveOutDate", question: "What day did you move out?" },
  LOCATION: { field: "location", question: "Where is the leak?" },
  ISSUE: { field: "issueDescription", question: "What is the problem?" },
  "ROACHES/RATS/BEDBUGS": { field: "pestType", question: "What pests did you see?" },
  "ELEVATOR / GARAGE DOOR / HALL LIGHTS / TRASH ROOM": { field: "commonArea", question: "What isn't working?" },
  "WHAT HAPPENED": { field: "lockoutAction", question: "What happened?" },
  "WHAT I CANNOT USE": { field: "cannotUse", question: "What can't you use?" },
  REASON: { field: "reason", question: "Why can't you use your parking space?" },
  "TRASH CHANGE": { field: "trashChange", question: "What changed with the trash?" },
  "DOOR / FOB / LOCK": { field: "accessItem", question: "Which door, fob, or lock isn't working?" },
  "WHAT WAS DAMAGED": { field: "damagedItem", question: "What was damaged?" },
};

const placeholderPattern = /\[([A-Z][A-Z /-]*)\]/g;

const findPlaceholders = (text: string) => [...new Set([...text.matchAll(placeholderPattern)].map((match) => match[1]))];

const textOf = (value: unknown) => String(value ?? "").trim();

/** Takes out an optional line, such as "Photos: [PHOTO/VIDEO].", when there is nothing to put in it. */
const dropLine = (template: string, placeholder: string) =>
  template
    .split("\n")
    .filter((line) => !line.includes(`[${placeholder}]`))
    .join("\n");

/** Longest apartment a notice carries, such as "3B" or "2nd floor rear". */
export const apartmentLimit = 20;

/** "3b", "#3B", and "apt. 3B" become "Apt 3B". Words such as "2nd floor" or "Unit 3" stay as typed. */
export const formatApartment = (value: string) => {
  const typed = value.replace(/[[\]\s]+/g, " ").trim().slice(0, apartmentLimit);
  const number = typed.replace(/^(?:(?:apartment|apt)\b\.?|#)[\s#]*/i, "").trim();
  if (!number) {
    return "";
  }
  const isWords = number === typed && (/^[a-z]{3,}/i.test(number) || /^\d+(?:st|nd|rd|th)\b/i.test(number));
  return isWords ? number : `Apt ${/^(?=.*\d)[a-z\d-]+$|^[a-z]{1,2}$/i.test(number) ? number.toUpperCase() : number}`;
};

/**
 * Whether the notice has a place for an apartment. A whole-building message comes from every resident,
 * and an address typed as "1435 W Albion Ave Apt 3" already has one.
 */
export const canAddApartment = (state: FormState, issue: IssueOption | undefined) => {
  if (!issue || issue.id === "building" || detectSensitiveContent(state.building).includes("unit")) {
    return false;
  }
  const { template, language } = chooseNoticeTemplate(state, issue);
  return language === "en" || template.includes("[ADDRESS]");
};

/** The template and its answers. A placeholder with no answer yet has an empty value. */
const prepareNotice = (state: FormState, issue: IssueOption, now: Date) => {
  const choice = chooseNoticeTemplate(state, issue);
  const { language } = choice;
  let { template } = choice;
  // English notices say "Dec 23, 2026". Other languages keep "2026-12-23", which has no English month name.
  const showDate = (value: string) => (language === "en" ? formatTimelineDate(value) : value);
  const today = state.today || formatDate(now);

  const values: Record<string, string> = {
    ADDRESS: textOf(state.building),
    TODAY: showDate(today),
    TIME: state.time,
    TEMP: textOf(state.temp),
    "PHOTO/VIDEO": textOf(state.attachment),
  };
  Object.entries(noticeFacts).forEach(([placeholder, { field }]) => {
    values[placeholder] = textOf(state[field]);
  });
  values["START DATE"] = showDate(state.startDate || (state.autoDates ? today : ""));
  values.DATE = showDate(state.eventDate);
  values.DATES = textOf(state.eventDates) || showDate(state.eventDate);
  values["DATE OF FIRST MESSAGE"] = showDate(state.firstMessageDate);
  values["MOVE-OUT DATE"] = showDate(state.moveOutDate);

  if (!values["PHOTO/VIDEO"]) {
    template = dropLine(template, "PHOTO/VIDEO");
  }
  if (!values.TEMP || !values.TIME) {
    template = dropLine(template, "TEMP");
  }
  // Only English has wording for a date the resident does not know. Other languages keep asking for it.
  const questions = findPlaceholders(template).flatMap((placeholder): NoticeQuestion[] => {
    const fact = noticeFacts[placeholder];
    if (!fact || (placeholder === "START DATE" && state.autoDates)) {
      return [];
    }
    return [language === "en" ? fact : { field: fact.field, question: fact.question }];
  });
  if (language === "en") {
    if (state.eventDateUnknown && !values.DATE) {
      template = template.replaceAll(" on [DATE]", "");
    }
    if (state.eventDateUnknown && !values.DATES) {
      template = template.replaceAll(" on [DATES]", "");
    }
    if (state.firstMessageDateUnknown && !values["DATE OF FIRST MESSAGE"]) {
      template = template
        .replace(/ first messaged you about (this problem|this) on \[DATE OF FIRST MESSAGE\]/g, " already messaged you about $1")
        .replace(/First message(?: date)?: \[DATE OF FIRST MESSAGE\]/g, "I already messaged you about this")
        .replaceAll(" on [DATE OF FIRST MESSAGE]", "");
    }
  }
  return { template, values, questions };
};

export type NoticeQuestion = NoticeFact;

/** The questions this notice needs answers to. Answered ones stay in the list. */
export const getNoticeQuestions = (state: FormState, issue: IssueOption | undefined, now: Date = new Date()): NoticeQuestion[] =>
  issue ? prepareNotice(state, issue, now).questions : [];

/** The first question that still needs an answer, for the button that takes the resident to it. */
export const getFirstUnanswered = (state: FormState, questions: readonly NoticeQuestion[]) =>
  questions.find(({ field, unknownField }) => !textOf(state[field]) && !(unknownField && state[unknownField]));

/** The menu building at this address, if there is one. "2400 W Wabansia Ave" is "2400 W Wabansia" in the menu. */
export const findListedBuilding = (address: string, buildings: ReadonlyArray<{ id: string }>) => {
  const typed = parseAddress(address);
  return buildings.find(({ id }) => {
    const listed = parseAddress(id);
    if (!typed.ok || !listed.ok) {
      return id.toLowerCase() === address.trim().toLowerCase();
    }
    const [a, b] = [typed.address, listed.address];
    return a.number === b.number && a.name === b.name && a.direction === b.direction && (!a.type || !b.type || a.type === b.type);
  })?.id;
};

/** Placeholders with no answer yet. A notice can be copied or sent only when this is empty. */
export const getNoticeBlanks = (state: FormState, issue: IssueOption | undefined, now: Date = new Date()): string[] => {
  if (!issue) {
    return [];
  }
  const { template, values } = prepareNotice(state, issue, now);
  return findPlaceholders(template).filter((placeholder) => !values[placeholder]);
};

/**
 * Notice text. A placeholder with no answer yet stays in [BRACKETS], and getNoticeBlanks lists it.
 * `apartment` is a separate argument, not part of FormState, because FormState is what records are
 * saved from. An apartment number is never saved (AGENTS.md §3.1).
 */
export const buildNoticeText = (
  state: FormState,
  issue: IssueOption | undefined,
  now: Date = new Date(),
  apartment: string = ""
) => {
  if (!issue) {
    return "";
  }
  const prepared = prepareNotice(state, issue, now);
  const { values } = prepared;
  let { template } = prepared;
  const door = canAddApartment(state, issue) ? formatApartment(apartment) : "";
  if (door && values.ADDRESS) {
    values.ADDRESS = `${values.ADDRESS}, ${door}`;
    // Some notices, such as the standard follow-ups, do not say where the resident lives.
    if (!template.includes("[ADDRESS]")) {
      template = `I live at [ADDRESS].\n${template}`;
    }
  }
  const filled = Object.fromEntries(Object.entries(values).filter(([, value]) => value));
  return withLeaseQuote(fillTemplate(template, filled), state);
};

/** Longest lease quote a notice carries. A clause, not a page. */
export const leaseQuoteLimit = 300;

/**
 * Adds "My lease, section 7, says: "…"." before the end of the notice. Only when the resident filled
 * both the section and the words and confirmed they come from the same part of the lease: a section
 * number that does not match its words lets the other side dismiss the whole notice.
 */
export const withLeaseQuote = (text: string, state: Pick<FormState, "leaseSection" | "leaseQuote" | "leaseChecked">) => {
  const section = state.leaseSection.trim().replace(/^(section|sec\.?|§)\s*/i, "");
  const quote = state.leaseQuote.replace(/\s+/g, " ").trim().replace(/^["“]|["”]$/g, "").slice(0, leaseQuoteLimit);
  if (!section || !quote || !state.leaseChecked) {
    return text;
  }
  return `${text.replace(/\n+$/, "")}\nMy lease, section ${section}, says: "${quote}"\n\n`;
};

/** When the problem started. For one household's problem, the date it happened or the move-out date. */
export const getCaseStartDate = (state: FormState, issue: IssueOption | undefined) =>
  issue?.personal ? state[issue.personal.dateField] : state.startDate;

const dayMs = 1000 * 60 * 60 * 24;

/** Days from start to today. Negative when the start date is in the future. */
const rawDaysOpen = (startDate: string, today: string, now: Date) => {
  if (!startDate) {
    return 0;
  }
  const start = new Date(startDate);
  const end = today ? new Date(today) : new Date(formatDate(now));
  return Math.floor((end.getTime() - start.getTime()) / dayMs);
};

export const computeDaysOpen = (startDate: string, today: string, now: Date = new Date()) =>
  Math.max(0, rawDaysOpen(startDate, today, now));

export type NextStep = {
  label: string;
  unlockDay: number;
  calendarLabel: string;
  detail: string;
  unlocked: boolean;
  remaining: number;
  calendarLink: string;
  /** `YYYY-MM-DD` the step opens, or "" without a start date. */
  reminderDate: string;
};

const nextStepDefinitions: readonly NextStepDefinition[] = [
  {
    label: "Send the first notice",
    unlockDay: 0,
    calendarLabel: "Send first notice",
    detail:
      "Send a short written notice to the owner or manager address the landlord gave you. Keep a copy. Write down the date you sent it.",
  },
  {
    label: "Send a follow-up",
    unlockDay: noticeUnlockDays.followUp,
    calendarLabel: "Send follow-up notice",
    detail: "If there is no repair date yet, send a follow-up. Include the date of your first message.",
  },
  {
    label: "Send a final reminder",
    unlockDay: noticeUnlockDays.finalReminder,
    calendarLabel: "Send final reminder",
    detail:
      "If there is still no repair date, send a final reminder. The next normal step after this is a 311 inspection request.",
  },
];

/** Escalation cues unlock by days open (AGENTS.md §6.1). */
export const buildNextSteps = ({
  startDate,
  today,
  building,
  issueLabel,
  steps = nextStepDefinitions,
  now = new Date(),
}: {
  startDate: string;
  today: string;
  building: string;
  issueLabel?: string;
  steps?: readonly NextStepDefinition[];
  now?: Date;
}): NextStep[] => {
  // Noon local time: "2026-10-21" alone parses as UTC midnight, which is the day before in Chicago.
  const start = startDate ? new Date(`${startDate}T12:00:00`) : null;
  const daysOpen = rawDaysOpen(startDate, today, now);
  const label = issueLabel || "maintenance issue";
  const buildingLabel = building || "your building";

  return steps.map((step) => {
    const reminderDate = start ? addDays(start, step.unlockDay) : null;
    const calendarDate = reminderDate ? formatCalendarDate(reminderDate) : "";
    const calendarLink = reminderDate
      ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
          `${step.calendarLabel}: ${label}`
        )}&details=${encodeURIComponent(`${step.detail}\nBuilding: ${buildingLabel}\nIssue: ${label}`)}&dates=${calendarDate}/${calendarDate}`
      : "";

    return {
      ...step,
      unlocked: daysOpen >= step.unlockDay,
      remaining: step.unlockDay - daysOpen,
      calendarLink,
      reminderDate: reminderDate ? formatDate(reminderDate) : "",
    };
  });
};

export type IssueDetail = { key: string; label: string; value: string };

/**
 * Filled-in detail fields for the chosen issue, in field order.
 * The form fills in the time by itself, so without a temperature nobody checked one, and the time is left out.
 */
export const collectIssueDetails = (state: FormState, fields: readonly IssueFieldKey[]): IssueDetail[] =>
  fields
    .filter((fieldKey) => fieldKey !== "time" || state.temp.trim() !== "")
    .map((fieldKey): IssueDetail | null => {
      const field = fieldDefinitions[fieldKey];
      const value = String(state[fieldKey as keyof FormState] ?? "").trim();
      return field && value ? { key: fieldKey, label: field.label, value } : null;
    })
    .filter((detail): detail is IssueDetail => Boolean(detail));

export const getIssueGuidance = (issueId: string) =>
  issueId in issue311Guidance ? issue311Guidance[issueId as keyof typeof issue311Guidance] : null;

export const buildGuidanceScript = (script: string, state: FormState) =>
  fill311Script(script, {
    startDate: formatTimelineDate(state.startDate),
    location: state.location,
    eventDate: formatTimelineDate(state.eventDate),
  });

/** Rule cards for "Help and sources", using the rules in effect on `onDate` (`YYYY-MM-DD`). */
export const collectRuleCards = (issueId: string, onDate?: string) =>
  getRuleCardsForIssue(issueId || undefined, onDate || undefined);
