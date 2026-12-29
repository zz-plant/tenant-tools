import {
  allIssues,
  fieldDefinitions,
  stages,
} from "../../data/noticeData";
import { detailCharacterLimit, type SubmissionStatus } from "../../lib/submissions";
import type { ExportAudience } from "../../lib/exportSummary";
import type { Stage } from "./types";

/** Short names for the problem buttons, so all of them fit on one phone screen. The notice keeps the full label. */
export const problemTileLabels: Partial<Record<string, string>> = {
  lockout: "Locked out, or utilities shut off",
  heat: "Heat not working",
  leak: "Leak or water damage",
  pests: "Roaches, rats, or bedbugs",
  entry: "Entry without notice",
  common: "Elevator or common areas",
  access: "Doors, fobs, or locks",
  trash: "Trash or recycling",
  parking: "Paid parking I can't use",
  "city-work": "City work in the way",
  damage: "Damage from building work",
  "no-timeline": "No repair date given",
  building: "Whole-building message",
  deposit: "Deposit not returned",
};

export const exportAudienceOptions: Array<{ id: ExportAudience; label: string; description: string }> = [
  {
    id: "inspector",
    label: "Inspector",
    description: "Dates, details, how many residents report it, and any 311 ticket.",
  },
  {
    id: "legal",
    label: "Legal aid",
    description: "Dates, details, how many residents report it, and any 311 ticket.",
  },
  {
    id: "management",
    label: "Management",
    description: "Dates and details only. Evidence, report counts, and 311 tickets are left out.",
  },
  {
    id: "personal",
    label: "Personal records",
    description: "A full copy for your own records.",
  },
];

export const exportStatusOptions: Array<{ id: SubmissionStatus; label: string; description: string }> = [
  {
    id: "open",
    label: "Open",
    description: "Still happening.",
  },
  {
    id: "resolved",
    label: "Resolved",
    description: "Fixed.",
  },
  {
    id: "archived",
    label: "Archived",
    description: "Closed for now.",
  },
];

export const stageOptions: Array<{ id: Stage; label: string; description: string }> = [
  {
    id: "A",
    label: stages.A,
    description: "Your first message about this problem.",
  },
  {
    id: "B",
    label: stages.B,
    description: "You wrote once and it still isn't fixed.",
  },
  {
    id: "C",
    label: stages.C,
    description: "You followed up and it still isn't fixed.",
  },
];

export const evidenceSafetyChecklist = [
  "Evidence stays private.",
  "Do not upload photos that show faces, names, mail labels, unit numbers, leases, or ID documents.",
  "Retake blurry or dark photos.",
  "Remove location data if you can.",
];


export const evidenceSafetySummary =
  "Do not upload photos with faces, names, mail labels, unit numbers, leases, or ID documents. Retake blurry or dark photos.";

export const freeTextSafetyNote = "Keep it short, and leave out names and unit numbers.";

export const detailWarningThreshold = detailCharacterLimit - 40;

export const factualTagOptions: Partial<Record<keyof typeof fieldDefinitions, string[]>> = {
  location: [
    "kitchen ceiling",
    "bathroom ceiling",
    "radiator pipe",
    "living room window",
    "under kitchen sink",
    "hallway outside unit",
  ],
  attachment: ["photo taken today", "video of leak", "screenshot of portal request"],
  pestType: ["roaches", "mice / rats", "bedbugs", "fruit flies"],
  commonArea: [
    "elevator out of service",
    "garage door stuck",
    "hallway lights out",
    "package room fobs",
    "trash chute blocked",
    "front entry callbox",
  ],
  lockoutAction: [
    "the locks were changed",
    "the door was blocked",
    "the heat was shut off",
    "the water was shut off",
    "the electricity was shut off",
    "the gas was shut off",
    "my things were removed",
    "I was told the locks will be changed",
    "I was told the utilities will be shut off",
  ],
  cannotUse: ["garage parking", "alley entrance", "trash area", "bike room"],
  reason: ["garage entrance blocked", "City work in the alley", "garage door broken"],
  trashChange: ["trash room locked", "bins moved outside", "trash chute closed", "recycling removed"],
  accessItem: ["front door fob", "garage fob", "unit lock", "garage door", "callbox"],
  damagedItem: ["car in garage spot", "bike", "items in storage", "unit floor"],
  issueDescription: [
    "no heat / radiators cold",
    "water leak from above",
    "elevator not working",
    "front entry door unlatched",
    "door fobs not scanning",
    "hot water not working",
  ],
};

/**
 * Problems where a resident may think about paying less rent for a service they lost. The builder
 * shows a short warning for these: paying less can lead to an eviction case (AGENTS.md §6.3).
 */
export const rentCreditIssues: ReadonlySet<string> = new Set(
  allIssues.filter((issue) => issue.rentCredit).map((issue) => issue.id)
);
