import { allIssues } from "./issueOptions";

export const fieldDefinitions = {
  temp: { label: "Temperature (°F)", type: "number", placeholder: "68" },
  time: { label: "Time you checked the temperature", type: "time" },
  location: { label: "Location (for leaks)", placeholder: "kitchen ceiling" },
  attachment: { label: "Evidence note (optional, private)", placeholder: "photo of ceiling leak" },
  eventDate: { label: "Event date", type: "date" },
  eventDates: { label: "Event date(s)", placeholder: "[DATES]" },
  eventDateTime: { label: "Event date/time", placeholder: "[DATE/TIME]" },
  moveOutDate: { label: "Move-out date", type: "date" },
  pestType: { label: "Pest type (roaches/rats/bedbugs)", placeholder: "ROACHES" },
  commonArea: { label: "Common area item", placeholder: "ELEVATOR" },
  lockoutAction: { label: "Lockout or shutoff action", placeholder: "LOCK ME OUT" },
  issueDescription: { label: "Issue description (building-wide)", placeholder: "broken elevator" },
  cannotUse: { label: "What I cannot use", placeholder: "garage parking" },
  reason: { label: "Why I cannot use it", placeholder: "garage entrance blocked" },
  trashChange: { label: "What changed", placeholder: "trash room locked" },
  accessItem: { label: "Door, fob, or lock", placeholder: "front door fob" },
  damagedItem: { label: "What was damaged", placeholder: "car in garage spot" },
} as const;

export type FieldDefinitionKey = keyof typeof fieldDefinitions;

/** The extra form fields for each problem type, from its file in `issues/`. */
export const issueFieldMap: Record<string, readonly FieldDefinitionKey[]> = Object.fromEntries(
  allIssues.map((issue) => [issue.id, issue.fields])
);

export const stages = {
  A: "First notice",
  B: "Follow-up",
  C: "Final reminder",
};

export const meaningMap = {
  A: ["It tells management what is wrong and asks for an answer.", "Keep a copy. It shows what you asked for and when."],
  B: ["It says that you wrote before and the problem is not fixed.", "It asks management again for an answer."],
  C: ["It says that the problem is still not fixed.", "It says what the next step is if nothing changes."],
};
