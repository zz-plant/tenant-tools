/*
 * Share messages and links for the resident group chat (for example, a WhatsApp community).
 *
 * Rules (AGENTS.md sections 3 and 4):
 * - A shared link is the page address only: no key, no query, no hash, no tracking tags.
 * - A message names the problem type, the start date, and a "me too" count. It never names a person,
 *   a unit, or the details a resident typed. Counts under 3 are left out, so a small count cannot
 *   point to the person who shared it.
 * - WhatsApp does not let apps post into groups, so this only builds a link that opens WhatsApp
 *   with the message filled in. The resident chooses the chat and taps Send.
 */
import { formatResidentReportCount } from "./reportCount";

/** The smallest "me too" count a share message will show. Smaller counts are left out. */
export const MIN_SHARED_COUNT = 3;

/** The page address with nothing after the path. The key, query, and hash are removed. */
export const cleanShareLink = (origin: string, pathname: string) => {
  const base = new URL(origin);
  const url = new URL(pathname, base.origin);
  return `${url.origin}${url.pathname}`;
};

/** The "me too" line for a share message, or null when the count is too small to show. */
export const meTooShareLine = (reportCount: number) => {
  if (!Number.isFinite(reportCount) || reportCount < MIN_SHARED_COUNT) {
    return null;
  }
  const shown = formatResidentReportCount(reportCount);
  return `${shown} neighbors tapped “Me too”.`;
};

export type RecordShareInput = {
  issueLabel: string;
  startDateLabel: string;
  reportCount: number;
};

/** The message for one problem record. The link is added by `withLink`. */
export const buildRecordShareText = ({ issueLabel, startDateLabel, reportCount }: RecordShareInput) =>
  [
    `Building problem: ${issueLabel}.`,
    `Started: ${startDateLabel}.`,
    meTooShareLine(reportCount),
    "If you have this problem too, open the link and tap “Me too”.",
    "You need the building key. No names are saved.",
  ]
    .filter((line): line is string => Boolean(line))
    .join("\n");

/** The message for the building list. It gives only the number of open problems. */
export const buildBuildingShareText = ({ openCount }: { openCount: number }) =>
  [
    openCount > 0
      ? `Our building has ${Math.floor(openCount)} open ${Math.floor(openCount) === 1 ? "problem" : "problems"} on Tenant Tools.`
      : "Our building keeps a record of repair problems on Tenant Tools.",
    "Open the link and tap “Me too” on the problems you have.",
    "You need the building key. No names are saved.",
  ].join("\n");

/** The message and the link, on separate lines. WhatsApp shows a preview for the link. */
export const withLink = (text: string, link: string) => (text ? `${text}\n${link}` : link);

/** A link that opens WhatsApp with the message filled in. It carries nothing but the message. */
export const buildWhatsAppShareUrl = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`;
