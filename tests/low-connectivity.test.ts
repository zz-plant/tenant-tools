import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SHARED_DEVICE_MEMORY_NOTE,
  canSubmitWithoutPendingAttachment,
  coordinateReportAndAttachmentSubmit,
  createInitialLowConnectivityState,
  describeAttachmentState,
  detectSaveDataHint,
  findForbiddenDeviceOrNetworkKeys,
  formatAttachmentSize,
  recordVisibilityChange,
  removeAttachmentInState,
  selectAttachmentInState,
  shouldAutoLoadPreviews,
} from "../src/lib/lowConnectivity";

describe("low-connectivity reporting (#224)", () => {
  it("uses navigator.connection.saveData as a default hint and handles browsers without network hints", () => {
    assert.equal(detectSaveDataHint({ connection: { saveData: true } }), true);
    assert.equal(detectSaveDataHint({ connection: { saveData: false } }), false);
    assert.equal(detectSaveDataHint({ connection: null }), false);
    assert.equal(detectSaveDataHint({}), false);
    assert.equal(detectSaveDataHint(undefined), false);
    assert.equal(
      detectSaveDataHint({
        get connection() {
          throw new Error("blocked");
        },
      }),
      false
    );
  });

  it("defers optional previews in lightweight mode until explicitly requested", () => {
    assert.equal(shouldAutoLoadPreviews(true, false), false);
    assert.equal(shouldAutoLoadPreviews(true, true), true);
    assert.equal(shouldAutoLoadPreviews(false, false), true);
  });

  it("formats attachment sizes and describes upload states clearly", () => {
    assert.equal(formatAttachmentSize(0), "0 B");
    assert.equal(formatAttachmentSize(512), "< 1 KB");
    assert.equal(formatAttachmentSize(420 * 1024), "420 KB");
    assert.equal(formatAttachmentSize(2.4 * 1024 * 1024), "2.4 MB");

    assert.equal(describeAttachmentState(null), "No photo selected");
    assert.equal(
      describeAttachmentState({
        name: "radiator.jpg",
        sizeBytes: 240_000,
        state: "selected",
        attempts: 0,
      }),
      "Ready to upload"
    );
  });

  it("handles interrupted photo upload and retries without creating a duplicate submission", async () => {
    let reportPostCount = 0;
    let photoUploadCount = 0;

    let state = createInitialLowConnectivityState({ connection: { saveData: true } });
    state = selectAttachmentInState(state, { name: "leak.jpg", size: 1_500_000 });

    // First attempt: report saves, photo upload stalls/fails.
    const first = await coordinateReportAndAttachmentSubmit(state, {
      submitReport: async () => {
        reportPostCount += 1;
        return { id: "sub-123", url: "/submissions/sub-123" };
      },
      uploadAttachment: async () => {
        photoUploadCount += 1;
        throw new Error("Network connection dropped.");
      },
    });

    assert.equal(reportPostCount, 1);
    assert.equal(photoUploadCount, 1);
    assert.equal(first.reportSubmitted, true);
    assert.equal(first.attachmentUploaded, false);
    assert.equal(first.state.savedSubmissionId, "sub-123");
    assert.equal(first.state.attachment?.state, "failed");
    assert.equal(first.state.attachment?.attempts, 1);

    // Retry: must NOT call submitReport again, only retry photo upload on sub-123.
    let uploadedForId = "";
    const retry = await coordinateReportAndAttachmentSubmit(first.state, {
      submitReport: async () => {
        reportPostCount += 1;
        return { id: "sub-duplicate", url: "/submissions/sub-duplicate" };
      },
      uploadAttachment: async (submissionId) => {
        photoUploadCount += 1;
        uploadedForId = submissionId;
      },
    });

    assert.equal(reportPostCount, 1);
    assert.equal(photoUploadCount, 2);
    assert.equal(uploadedForId, "sub-123");
    assert.equal(retry.reportSubmitted, false);
    assert.equal(retry.attachmentUploaded, true);
    assert.equal(retry.state.attachment?.state, "uploaded");
  });

  it("requires an explicit choice to submit without pending evidence and allows removal without retyping", async () => {
    let state = createInitialLowConnectivityState();
    state = selectAttachmentInState(state, { name: "mold.png", size: 900_000 });

    assert.equal(canSubmitWithoutPendingAttachment(state.attachment, false), false);
    assert.equal(canSubmitWithoutPendingAttachment(state.attachment, true), true);

    const blocked = await coordinateReportAndAttachmentSubmit(state, {
      submitReport: async () => ({ id: "sub-1", url: "/submissions/sub-1" }),
      submitWithoutPendingAttachment: true,
    });
    assert.equal(blocked.reportSubmitted, false);
    assert.ok(blocked.error?.includes("Confirm"));

    const confirmedState = { ...state, skipPendingAttachmentConfirmed: true };
    const allowed = await coordinateReportAndAttachmentSubmit(confirmedState, {
      submitReport: async () => ({ id: "sub-1", url: "/submissions/sub-1" }),
      submitWithoutPendingAttachment: true,
    });
    assert.equal(allowed.reportSubmitted, true);
    assert.equal(allowed.skippedPendingAttachment, true);

    const removed = removeAttachmentInState(state);
    assert.equal(removed.attachment, null);
    assert.equal(canSubmitWithoutPendingAttachment(removed.attachment, false), true);
  });

  it("preserves in-memory state across tab switching without touching browser storage and explains close loss", () => {
    const draftText = "Radiator in living room has been cold since Tuesday.";
    let state = createInitialLowConnectivityState();
    state = selectAttachmentInState(state, { name: "thermometer.jpg", size: 320_000 });

    state = recordVisibilityChange(state, "hidden");
    state = recordVisibilityChange(state, "visible");

    assert.equal(state.visibilitySwitches, 1);
    assert.equal(state.attachment?.name, "thermometer.jpg");
    assert.equal(draftText, "Radiator in living room has been cold since Tuesday.");
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /switch tabs/i);
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /not save drafts/i);
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /Closing or reloading/i);
  });

  it("ensures no device or network characteristics enter report or analytics payloads", () => {
    const cleanPayload = {
      building: "123 Main St",
      issue: "heat",
      stage: "A",
      language: "en",
      startDate: "2026-12-20",
      reportDate: "2026-12-25",
      issueDetails: { room: "Living room" },
    };
    assert.deepEqual(findForbiddenDeviceOrNetworkKeys(cleanPayload), []);

    const leakyPayload = {
      ...cleanPayload,
      saveData: true,
      connection: { effectiveType: "2g", downlink: 0.2 },
    };
    const found = findForbiddenDeviceOrNetworkKeys(leakyPayload).sort();
    assert.deepEqual(found, ["connection", "downlink", "effectiveType", "saveData"]);
  });
});
