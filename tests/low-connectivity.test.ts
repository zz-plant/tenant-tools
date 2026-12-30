import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SHARED_DEVICE_MEMORY_NOTE,
  canSubmitWithoutPendingAttachment,
  describeAttachmentState,
  detectSaveDataHint,
  formatAttachmentSize,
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

  it("requires an explicit choice to submit while a photo is still pending", () => {
    const photo = { name: "mold.png", sizeBytes: 900_000, attempts: 0 };

    for (const state of ["selected", "preparing", "uploading", "failed"] as const) {
      assert.equal(canSubmitWithoutPendingAttachment({ ...photo, state }, false), false, state);
      assert.equal(canSubmitWithoutPendingAttachment({ ...photo, state }, true), true, state);
    }
    assert.equal(canSubmitWithoutPendingAttachment({ ...photo, state: "uploaded" }, false), true);
    assert.equal(canSubmitWithoutPendingAttachment(null, false), true);
  });

  it("explains that text and photos are not kept after the page closes", () => {
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /switch tabs/i);
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /not save drafts/i);
    assert.match(SHARED_DEVICE_MEMORY_NOTE, /Closing or reloading/i);
  });
});
