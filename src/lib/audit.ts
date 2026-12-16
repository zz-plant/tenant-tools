export const AUDIT_EVENT_TTL_SECONDS = 60 * 60 * 24 * 90;

export type AuditEventAction =
  | "submission.create"
  | "submission.status.update"
  | "submission.report.increment"
  | "submission.merge"
  | "submission.event.add"
  | "submission.event.remove"
  | "building.key.issue"
  | "building.key.remove"
  | "building.key.listed"
  | "building.export"
  | "building.wipe"
  | "building.canvass.save"
  | "building.contacts.save"
  | "evidence.upload"
  | "evidence.delete";

export type AuditEventOutcome = "success" | "rejected";

export type AuditEvent = {
  id: string;
  action: AuditEventAction;
  outcome: AuditEventOutcome;
  createdAt: string;
  resourceId?: string;
  scope?: "resident" | "steward" | "public";
};

export const createAuditEvent = (event: Omit<AuditEvent, "id" | "createdAt">): AuditEvent => ({
  id: crypto.randomUUID(),
  createdAt: new Date().toISOString(),
  ...event,
});
