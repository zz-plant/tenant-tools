/**
 * Low-connectivity repair reporting helpers.
 *
 * Pure state and formatting utilities kept independent of the DOM and storage.
 * Drafts and attachments stay in memory only while the page is open so shared
 * devices never keep sensitive resident drafts on disk.
 */

export type AttachmentUploadState =
  | "idle"
  | "selected"
  | "preparing"
  | "uploading"
  | "uploaded"
  | "failed"
  | "removed";

export type PendingAttachment = {
  name: string;
  sizeBytes: number;
  state: AttachmentUploadState;
  attempts: number;
  errorMessage?: string;
};

export const SHARED_DEVICE_MEMORY_NOTE =
  "Your text stays on this page while it is open, even if you switch tabs. We do not save drafts or photos on this device. Closing or reloading this page clears unsaved text and pending photos.";

/**
 * Reads navigator.connection.saveData as an optional default hint for lightweight mode.
 * Returns false safely when the browser does not expose Network Information hints.
 */
export const detectSaveDataHint = (source?: unknown): boolean => {
  try {
    if (!source || typeof source !== "object") {
      return false;
    }
    const connection = (source as { connection?: { saveData?: unknown } | null }).connection;
    return connection?.saveData === true;
  } catch {
    return false;
  }
};

export const formatAttachmentSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  if (bytes < 1024) {
    return "< 1 KB";
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const describeAttachmentState = (attachment: PendingAttachment | null): string => {
  if (!attachment || attachment.state === "idle" || attachment.state === "removed") {
    return "No photo selected";
  }
  switch (attachment.state) {
    case "selected":
      return "Ready to upload";
    case "preparing":
      return "Removing location details...";
    case "uploading":
      return "Uploading photo...";
    case "uploaded":
      return "Photo uploaded";
    case "failed":
      return attachment.errorMessage || "Upload stopped. You can try again or remove the photo.";
    default:
      return "Ready to upload";
  }
};

export const shouldAutoLoadPreviews = (
  lightweightMode: boolean,
  previewsRequested: boolean
): boolean => !lightweightMode || previewsRequested;

export const hasPendingAttachment = (attachment: PendingAttachment | null): boolean =>
  Boolean(
    attachment &&
      (attachment.state === "selected" ||
        attachment.state === "preparing" ||
        attachment.state === "uploading" ||
        attachment.state === "failed")
  );

/**
 * Requires an explicit choice before submitting a report without a pending or failed photo.
 */
export const canSubmitWithoutPendingAttachment = (
  attachment: PendingAttachment | null,
  explicitChoiceConfirmed: boolean
): boolean => {
  if (!hasPendingAttachment(attachment)) {
    return true;
  }
  return explicitChoiceConfirmed === true;
};
