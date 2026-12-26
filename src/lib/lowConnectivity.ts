/**
 * Low-connectivity repair reporting helpers.
 *
 * Pure state and formatting utilities kept independent of the DOM and storage.
 * Drafts and attachments stay in memory only while the page is open so shared
 * devices never keep sensitive resident drafts on disk.
 */

export type NetworkHintSource = {
  connection?: {
    saveData?: unknown;
  } | null;
} | null | undefined;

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

export type LowConnectivityReportState = {
  lightweightMode: boolean;
  previewsRequested: boolean;
  savedSubmissionId: string | null;
  savedSubmissionUrl: string | null;
  attachment: PendingAttachment | null;
  skipPendingAttachmentConfirmed: boolean;
  visibilitySwitches: number;
};

export const SHARED_DEVICE_MEMORY_NOTE =
  "Your text stays on this page while it is open, even if you switch tabs. We do not save drafts or photos on this device. Closing or reloading this page clears unsaved text and pending photos.";

export const FORBIDDEN_DEVICE_NETWORK_KEYS = [
  "saveData",
  "lightweightMode",
  "connection",
  "effectiveType",
  "downlink",
  "rtt",
  "userAgent",
  "deviceMemory",
  "hardwareConcurrency",
  "platform",
  "networkHint",
] as const;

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

export const createInitialLowConnectivityState = (
  source?: NetworkHintSource
): LowConnectivityReportState => ({
  lightweightMode: detectSaveDataHint(source),
  previewsRequested: false,
  savedSubmissionId: null,
  savedSubmissionUrl: null,
  attachment: null,
  skipPendingAttachmentConfirmed: false,
  visibilitySwitches: 0,
});

export const selectAttachmentInState = (
  state: LowConnectivityReportState,
  file: { name: string; size: number }
): LowConnectivityReportState => ({
  ...state,
  attachment: {
    name: file.name,
    sizeBytes: file.size,
    state: "selected",
    attempts: 0,
  },
  skipPendingAttachmentConfirmed: false,
});

export const removeAttachmentInState = (
  state: LowConnectivityReportState
): LowConnectivityReportState => ({
  ...state,
  attachment: null,
  skipPendingAttachmentConfirmed: false,
});

export const recordVisibilityChange = (
  state: LowConnectivityReportState,
  visibilityState: "hidden" | "visible"
): LowConnectivityReportState => ({
  ...state,
  visibilitySwitches:
    visibilityState === "visible" ? state.visibilitySwitches + 1 : state.visibilitySwitches,
});

export type ReportSubmissionResult = {
  id: string;
  url: string;
};

export type CoordinatedSubmitOutcome = {
  state: LowConnectivityReportState;
  reportSubmitted: boolean;
  attachmentUploaded: boolean;
  skippedPendingAttachment: boolean;
  error?: string;
};

/**
 * Coordinates saving a repair report and uploading an optional photo without duplicate
 * submissions on retry. If the report already saved and the photo stalled, retrying
 * only re-attempts the photo upload against the saved submission ID.
 */
export const coordinateReportAndAttachmentSubmit = async (
  initialState: LowConnectivityReportState,
  actions: {
    submitReport: () => Promise<ReportSubmissionResult>;
    uploadAttachment?: (submissionId: string) => Promise<void>;
    submitWithoutPendingAttachment?: boolean;
  }
): Promise<CoordinatedSubmitOutcome> => {
  let state = { ...initialState };
  const pending = hasPendingAttachment(state.attachment);

  if (actions.submitWithoutPendingAttachment) {
    if (!canSubmitWithoutPendingAttachment(state.attachment, state.skipPendingAttachmentConfirmed)) {
      return {
        state,
        reportSubmitted: false,
        attachmentUploaded: false,
        skippedPendingAttachment: false,
        error: "Confirm that you want to save the report without the pending photo.",
      };
    }

    let reportSubmitted = false;
    if (!state.savedSubmissionId) {
      const saved = await actions.submitReport();
      state = {
        ...state,
        savedSubmissionId: saved.id,
        savedSubmissionUrl: saved.url,
      };
      reportSubmitted = true;
    }

    return {
      state,
      reportSubmitted,
      attachmentUploaded: false,
      skippedPendingAttachment: pending,
    };
  }

  let reportSubmitted = false;
  if (!state.savedSubmissionId) {
    const saved = await actions.submitReport();
    state = {
      ...state,
      savedSubmissionId: saved.id,
      savedSubmissionUrl: saved.url,
    };
    reportSubmitted = true;
  }

  if (!pending || !state.attachment || !actions.uploadAttachment) {
    return {
      state,
      reportSubmitted,
      attachmentUploaded: false,
      skippedPendingAttachment: false,
    };
  }

  const attempts = state.attachment.attempts + 1;
  state = {
    ...state,
    attachment: {
      ...state.attachment,
      state: "uploading",
      attempts,
      errorMessage: undefined,
    },
  };

  try {
    await actions.uploadAttachment(state.savedSubmissionId!);
    state = {
      ...state,
      attachment: {
        ...state.attachment!,
        state: "uploaded",
        attempts,
        errorMessage: undefined,
      },
      skipPendingAttachmentConfirmed: false,
    };
    return {
      state,
      reportSubmitted,
      attachmentUploaded: true,
      skippedPendingAttachment: false,
    };
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "The photo upload stopped. Your report text is still here. Try again or remove the photo.";
    state = {
      ...state,
      attachment: {
        ...state.attachment!,
        state: "failed",
        attempts,
        errorMessage: message,
      },
    };
    return {
      state,
      reportSubmitted,
      attachmentUploaded: false,
      skippedPendingAttachment: false,
      error: message,
    };
  }
};

/**
 * Recursively inspects an outgoing report or analytics payload to confirm that no
 * device or network characteristics leaked into it.
 */
export const findForbiddenDeviceOrNetworkKeys = (payload: unknown): string[] => {
  const forbidden = new Set<string>(FORBIDDEN_DEVICE_NETWORK_KEYS);
  const found = new Set<string>();

  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (forbidden.has(key)) {
        found.add(key);
      }
      walk(nested);
    }
  };

  walk(payload);
  return [...found];
};
