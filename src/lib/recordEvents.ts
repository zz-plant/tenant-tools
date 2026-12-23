import { getSensitiveContentMessages, isValidDateString, sanitizeLimitedText } from "./validation";

/*
 * Dated facts a resident adds to a saved record after the first notice: management replies,
 * portal requests closed without a repair, offers of entry, city inspections, and changes that
 * came after a repair request. Each fact is a type from a fixed list, a date, and for some types
 * a short reference: a work order or 311 number, or how a notice was sent. There is no free text.
 */

export const recordEventTypes = [
  "follow_up_sent",
  "final_notice_sent",
  "asked_again",
  "reply_due",
  "management_replied",
  "management_notice",
  "repair_date_promised",
  "repair_visit_missed",
  "portal_marked_complete",
  "meeting_held",
  "credit_given",
  "entry_offered",
  "entry_notice_received",
  "inspection_done",
  "request_311_filed",
  "ward_office_asked",
  "repair_completed",
  "fixed_after_letter",
  "fixed_after_311",
  "rent_increase_notice",
  "nonrenewal_notice",
  "service_reduced",
  "fee_charged",
  "eviction_notice",
] as const;

export type RecordEventType = (typeof recordEventTypes)[number];

export type RecordEventGroup = "follow_up" | "access" | "city" | "result" | "after_request";

type RecordEventDefinition = {
  label: string;
  group: RecordEventGroup;
  /** Label for the date field. */
  dateLabel: string;
  /** Deadlines and promised dates can be in the future. Other facts cannot. */
  allowsFuture?: boolean;
  /** Present when the fact takes a short reference number. */
  refLabel?: string;
  /** Word shown before the reference in the timeline, for example "work order 12345". */
  refPrefix?: string;
};

export const recordEventDefinitions: Record<RecordEventType, RecordEventDefinition> = {
  follow_up_sent: {
    label: "Follow-up notice sent",
    group: "follow_up",
    dateLabel: "Date sent",
    refLabel: "How you sent it (optional)",
    refPrefix: "by",
  },
  final_notice_sent: {
    label: "Final reminder sent",
    group: "follow_up",
    dateLabel: "Date sent",
    refLabel: "How you sent it (optional)",
    refPrefix: "by",
  },
  asked_again: {
    label: "Asked management again, not fixed yet",
    group: "follow_up",
    dateLabel: "Date you asked",
    refLabel: "How you asked (optional)",
    refPrefix: "by",
  },
  reply_due: {
    label: "Reply requested by",
    group: "follow_up",
    dateLabel: "Date the reply is due",
    allowsFuture: true,
  },
  management_replied: { label: "Management replied", group: "follow_up", dateLabel: "Date of the reply" },
  management_notice: {
    label: "Notice from management received",
    group: "follow_up",
    dateLabel: "Date the notice arrived",
    refLabel: "How it came (optional)",
    refPrefix: "by",
  },
  repair_date_promised: {
    label: "Repair date promised",
    group: "follow_up",
    dateLabel: "Promised repair date",
    allowsFuture: true,
  },
  repair_visit_missed: {
    label: "Repair visit was scheduled, but no one came",
    group: "follow_up",
    dateLabel: "Date of the missed visit",
  },
  portal_marked_complete: {
    label: "Portal request marked complete, but not fixed",
    group: "follow_up",
    dateLabel: "Date it was marked complete",
    refLabel: "Work order number (optional)",
    refPrefix: "work order",
  },
  meeting_held: {
    label: "Residents met with management",
    group: "follow_up",
    dateLabel: "Date of the meeting",
  },
  credit_given: {
    label: "Management gave a credit or refund",
    group: "follow_up",
    dateLabel: "Date of the credit or refund",
  },
  entry_offered: {
    label: "Resident offered entry for repair or treatment",
    group: "access",
    dateLabel: "Date entry was offered",
  },
  entry_notice_received: {
    label: "Notice of entry from management received",
    group: "access",
    dateLabel: "Date the notice arrived",
    refLabel: "How it came (optional)",
    refPrefix: "by",
  },
  inspection_done: {
    label: "City inspection happened",
    group: "city",
    dateLabel: "Date of the inspection",
    refLabel: "Inspection or 311 number (optional)",
    refPrefix: "number",
  },
  request_311_filed: {
    label: "311 request filed",
    group: "city",
    dateLabel: "Date of the 311 request",
    refLabel: "311 request number (optional)",
    refPrefix: "number",
  },
  ward_office_asked: {
    label: "Asked the ward office for help",
    group: "city",
    dateLabel: "Date you asked",
  },
  repair_completed: { label: "Repair completed", group: "result", dateLabel: "Date it was fixed" },
  fixed_after_letter: { label: "Fixed after the joint letter", group: "result", dateLabel: "Date it was fixed" },
  fixed_after_311: {
    label: "Fixed after a 311 request or inspection",
    group: "result",
    dateLabel: "Date it was fixed",
  },
  rent_increase_notice: {
    label: "Rent increase notice received",
    group: "after_request",
    dateLabel: "Date the notice arrived",
  },
  nonrenewal_notice: {
    label: "Lease non-renewal notice received",
    group: "after_request",
    dateLabel: "Date the notice arrived",
  },
  service_reduced: {
    label: "A building service was reduced or removed",
    group: "after_request",
    dateLabel: "Date it started",
  },
  fee_charged: {
    label: "A late fee or new charge was added",
    group: "after_request",
    dateLabel: "Date the charge was added",
  },
  eviction_notice: {
    label: "Eviction or lease termination notice received",
    group: "after_request",
    dateLabel: "Date the notice arrived",
  },
};

/** Suggestions for "How you sent it" and "How it came". Residents can type something else. */
export const deliveryMethodSuggestions = [
  "email",
  "rent portal",
  "mail",
  "certified mail",
  "in person",
  "text message",
  "note on the door",
] as const;

/** True when the fact's reference says how a notice was sent, not a number. */
export const takesDeliveryMethod = (type: RecordEventType) => recordEventDefinitions[type].refPrefix === "by";

export const recordEventGroups: Array<{ id: RecordEventGroup; label: string }> = [
  { id: "follow_up", label: "Management follow-up" },
  { id: "access", label: "Entry for repairs" },
  { id: "city", label: "City" },
  { id: "result", label: "Result" },
  { id: "after_request", label: "Changes after a repair request" },
];

/** Facts that record a win: the problem was fixed. */
export const winEventTypes = recordEventTypes.filter((type) => recordEventDefinitions[type].group === "result");

/** Fact types that are not shown in summaries meant for management. */
export const afterRequestEventTypes = recordEventTypes.filter(
  (type) => recordEventDefinitions[type].group === "after_request"
);

export type RecordEvent = {
  id: string;
  type: RecordEventType;
  date: string;
  ref?: string;
};

export type RecordEventInput = Omit<RecordEvent, "id">;

export const maxRecordEvents = 30;
export const recordEventRefLimit = 40;
/** Deadlines and promised dates more than a year ahead are almost always typing mistakes. */
const maxFutureDays = 366;

export const isRecordEventType = (value: unknown): value is RecordEventType =>
  typeof value === "string" && (recordEventTypes as readonly string[]).includes(value);

const addDaysIso = (isoDate: string, days: number) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
};

/**
 * Checks a new fact. `today` is the server date (`YYYY-MM-DD`). One extra day is allowed for
 * residents whose local date is ahead of the server.
 */
export const validateRecordEventInput = (
  payload: unknown,
  today: string
): { ok: true; data: RecordEventInput } | { ok: false; errors: string[] } => {
  if (!payload || typeof payload !== "object") {
    return { ok: false, errors: ["Payload must be an object."] };
  }
  const data = payload as Record<string, unknown>;
  const errors: string[] = [];

  if (!isRecordEventType(data.type)) {
    return { ok: false, errors: ["Choose what happened from the list."] };
  }
  const definition = recordEventDefinitions[data.type];

  const date = typeof data.date === "string" ? data.date : "";
  if (!isValidDateString(date)) {
    errors.push("Check the date.");
  } else if (!definition.allowsFuture && date > addDaysIso(today, 1)) {
    errors.push("The date can't be in the future.");
  } else if (date > addDaysIso(today, maxFutureDays)) {
    errors.push("The date is too far in the future.");
  } else if (date < "2000-01-01") {
    errors.push("Check the date.");
  }

  let ref: string | undefined;
  if (definition.refLabel && typeof data.ref === "string") {
    ref = sanitizeLimitedText(data.ref, recordEventRefLimit) || undefined;
    if (ref) {
      // Work order and 311 numbers can be 10 digits, so only formatted phone numbers are rejected.
      getSensitiveContentMessages(ref, { allowBareDigitRuns: true }).forEach((message) =>
        errors.push(`Number: ${message}`)
      );
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, data: { type: data.type, date, ...(ref ? { ref } : {}) } };
};

export const createRecordEvent = (input: RecordEventInput): RecordEvent => ({
  id: crypto.randomUUID().replace(/-/g, "").slice(0, 16),
  ...input,
});

/** Reads a stored fact defensively. Returns null for anything that is not a valid fact. */
export const parseRecordEvent = (id: string, value: unknown): RecordEvent | null => {
  if (!value || typeof value !== "object") {
    return null;
  }
  const raw = value as Record<string, unknown>;
  if (!isRecordEventType(raw.type) || typeof raw.date !== "string" || !isValidDateString(raw.date)) {
    return null;
  }
  const ref = typeof raw.ref === "string" && raw.ref ? raw.ref.slice(0, recordEventRefLimit) : undefined;
  return { id, type: raw.type, date: raw.date, ...(ref ? { ref } : {}) };
};

/** "Portal request marked complete, but not fixed (work order 12345)" */
export const formatRecordEventLabel = (event: Pick<RecordEvent, "type" | "ref">) => {
  const definition = recordEventDefinitions[event.type];
  return event.ref && definition.refPrefix
    ? `${definition.label} (${definition.refPrefix} ${event.ref})`
    : definition.label;
};

/** Facts in date order, oldest first. */
export const sortRecordEvents = (events: RecordEvent[]) =>
  [...events].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

/** Short names for the follow-up facts counted in the printable building summary. */
const followUpSummaryLabels: Partial<Record<RecordEventType, string>> = {
  follow_up_sent: "Follow-ups sent",
  final_notice_sent: "Final reminders sent",
  asked_again: "Asked again",
  portal_marked_complete: "Marked complete, not fixed",
  repair_visit_missed: "Missed repair visits",
  entry_offered: "Entry offered",
  entry_notice_received: "Entry notices received",
  management_replied: "Management replies",
  management_notice: "Notices from management",
  meeting_held: "Meetings with management",
  credit_given: "Credits or refunds",
  inspection_done: "City inspections",
  request_311_filed: "311 requests",
  ward_office_asked: "Asked the ward office",
  repair_completed: "Repair completed",
  fixed_after_letter: "Fixed after joint letter",
  fixed_after_311: "Fixed after 311",
};

/**
 * "Marked complete, not fixed: 2; Entry offered: 1" for one record.
 * Changes after a repair request are left out: this summary can go to an inspector.
 */
export const summarizeFollowUpFacts = (events: RecordEvent[]) => {
  const counts = new Map<RecordEventType, number>();
  events.forEach((event) => {
    if (followUpSummaryLabels[event.type]) {
      counts.set(event.type, (counts.get(event.type) ?? 0) + 1);
    }
  });
  return recordEventTypes
    .filter((type) => counts.has(type))
    .map((type) => `${followUpSummaryLabels[type]}: ${counts.get(type)}`)
    .join("; ");
};

