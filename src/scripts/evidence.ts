/*
 * Private evidence on the record page.
 * Photos are re-drawn on a canvas before upload. This drops EXIF data such as GPS location,
 * device name, and time. The server strips metadata again as a second layer.
 * Selected photos stay in memory only while the page stays open and are never saved to storage.
 */

import {
  describeAttachmentState,
  detectSaveDataHint,
  formatAttachmentSize,
  shouldAutoLoadPreviews,
  type PendingAttachment,
} from "../lib/lowConnectivity";

const MAX_EDGE = 2048;
const MAX_BYTES = 5 * 1024 * 1024;

const root = document.querySelector("[data-evidence]") as HTMLElement | null;

type EvidenceItem = { id: string; url: string; createdAt: string };

const reencodeAsJpeg = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser can't open this photo. Try another browser.");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) {
    throw new Error("Your browser can't open this photo. Try again.");
  }
  return blob;
};

if (root) {
  const submissionId = root.dataset.submissionId || "";
  const isSteward = root.dataset.isSteward === "true";
  const grid = root.querySelector("[data-evidence-grid]") as HTMLElement | null;
  const countEl = root.querySelector("[data-evidence-count]") as HTMLElement | null;
  const form = root.querySelector("[data-evidence-form]") as HTMLFormElement | null;
  const fileInput = root.querySelector("[data-evidence-file]") as HTMLInputElement | null;
  const confirm = root.querySelector("[data-evidence-confirm]") as HTMLInputElement | null;
  const submit = root.querySelector("[data-evidence-submit]") as HTMLButtonElement | null;
  const retryBtn = root.querySelector("[data-evidence-retry]") as HTMLButtonElement | null;
  const removeBtn = root.querySelector("[data-evidence-remove]") as HTMLButtonElement | null;
  const metaEl = root.querySelector("[data-evidence-meta]") as HTMLElement | null;
  const status = root.querySelector("[data-evidence-status]") as HTMLElement | null;
  const lightweightToggle = root.querySelector("[data-evidence-lightweight]") as HTMLInputElement | null;
  const loadPreviewsBtn = root.querySelector("[data-evidence-load-previews]") as HTMLButtonElement | null;
  const apiBase = `/api/submissions/${encodeURIComponent(submissionId)}/evidence`;

  let lightweightMode = detectSaveDataHint(typeof navigator !== "undefined" ? navigator : undefined);
  let previewsRequested = false;
  let loadedItems: EvidenceItem[] = [];
  let selectedFile: File | null = null;
  let pendingAttachment: PendingAttachment | null = null;

  if (lightweightToggle) {
    lightweightToggle.checked = lightweightMode;
  }

  const setStatus = (message: string) => {
    if (status) status.textContent = message;
  };

  const renderAttachmentMeta = () => {
    if (metaEl) {
      if (!pendingAttachment) {
        metaEl.hidden = true;
        metaEl.textContent = "";
      } else {
        metaEl.hidden = false;
        metaEl.textContent = `${pendingAttachment.name} (${formatAttachmentSize(pendingAttachment.sizeBytes)}) — ${describeAttachmentState(pendingAttachment)}`;
      }
    }
    if (retryBtn) {
      retryBtn.hidden = pendingAttachment?.state !== "failed";
      retryBtn.disabled = pendingAttachment?.state !== "failed" || !confirm?.checked || !selectedFile;
    }
    if (removeBtn) {
      removeBtn.hidden = !selectedFile;
      removeBtn.disabled = !selectedFile || pendingAttachment?.state === "uploading" || pendingAttachment?.state === "preparing";
    }
  };

  const refreshSubmitState = () => {
    const busy = pendingAttachment?.state === "preparing" || pendingAttachment?.state === "uploading";
    if (submit) {
      submit.disabled = busy || !(confirm?.checked && selectedFile);
    }
    renderAttachmentMeta();
  };

  const render = (items: EvidenceItem[]) => {
    loadedItems = items;
    if (countEl) countEl.textContent = String(items.length);
    if (!grid) return;
    grid.replaceChildren();

    const showPreviews = shouldAutoLoadPreviews(lightweightMode, previewsRequested);
    if (loadPreviewsBtn) {
      loadPreviewsBtn.hidden = showPreviews || items.length === 0;
    }
    if (!showPreviews) {
      if (items.length > 0) {
        const note = document.createElement("p");
        note.className = "helper";
        note.textContent = `Lightweight mode is on. ${items.length} ${items.length === 1 ? "photo is" : "photos are"} on file. Tap “Load photo previews” to view.`;
        grid.append(note);
      }
      return;
    }

    items.forEach((item, index) => {
      const figure = document.createElement("figure");
      figure.className = "evidence-item";
      const image = document.createElement("img");
      image.src = item.url;
      image.alt = `Evidence photo ${index + 1}`;
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      figure.append(image);
      if (isSteward) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "button button-compact button-secondary";
        remove.textContent = "Remove photo";
        remove.addEventListener("click", async () => {
          if (!window.confirm("Remove this photo? This is for photos that show a face, a name, or something else unsafe.")) return;
          remove.disabled = true;
          const response = await fetch(`${apiBase}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
          if (response.ok) {
            setStatus("Photo removed.");
            await load();
          } else {
            setStatus("We couldn't remove the photo. Try again.");
            remove.disabled = false;
          }
        });
        figure.append(remove);
      }
      grid.append(figure);
    });
  };

  const load = async () => {
    try {
      const response = await fetch(apiBase, { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && Array.isArray(payload.items)) {
        render(payload.items as EvidenceItem[]);
      }
    } catch {
      setStatus("We couldn't load the photos. Reload the page.");
    }
  };

  const uploadSelectedPhoto = async () => {
    const file = selectedFile;
    if (!file || !confirm?.checked || !submit) return;
    const attempts = (pendingAttachment?.attempts ?? 0) + 1;
    pendingAttachment = {
      name: file.name,
      sizeBytes: file.size,
      state: "preparing",
      attempts,
    };
    refreshSubmitState();
    setStatus("Removing location details...");

    try {
      const prepared = await reencodeAsJpeg(file);
      if (prepared.size > MAX_BYTES) {
        throw new Error("The photo is too large. The limit is 5 MB.");
      }
      pendingAttachment = {
        ...pendingAttachment,
        sizeBytes: prepared.size,
        state: "uploading",
      };
      refreshSubmitState();
      setStatus("Uploading...");

      const response = await fetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: prepared,
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "The upload stopped. Try again or remove the photo.");
      }

      pendingAttachment = {
        ...pendingAttachment,
        state: "uploaded",
      };
      setStatus("Photo saved. Only residents with the key can see it.");
      selectedFile = null;
      pendingAttachment = null;
      form?.reset();
      if (lightweightToggle) {
        lightweightToggle.checked = lightweightMode;
      }
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : "The upload stopped. Try again or remove the photo.";
      pendingAttachment = {
        name: file.name,
        sizeBytes: file.size,
        state: "failed",
        attempts,
        errorMessage: message,
      };
      setStatus(message);
    } finally {
      refreshSubmitState();
    }
  };

  lightweightToggle?.addEventListener("change", () => {
    lightweightMode = lightweightToggle.checked;
    if (!lightweightMode) {
      previewsRequested = true;
    } else {
      previewsRequested = false;
    }
    render(loadedItems);
  });

  loadPreviewsBtn?.addEventListener("click", () => {
    previewsRequested = true;
    render(loadedItems);
  });

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0] ?? null;
    selectedFile = file;
    pendingAttachment = file
      ? {
          name: file.name,
          sizeBytes: file.size,
          state: "selected",
          attempts: 0,
        }
      : null;
    setStatus("");
    refreshSubmitState();
  });

  confirm?.addEventListener("change", refreshSubmitState);

  retryBtn?.addEventListener("click", () => {
    void uploadSelectedPhoto();
  });

  removeBtn?.addEventListener("click", () => {
    selectedFile = null;
    pendingAttachment = null;
    if (fileInput) {
      fileInput.value = "";
    }
    setStatus("Photo removed before upload.");
    refreshSubmitState();
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    void uploadSelectedPhoto();
  });

  // Keep selected file and upload state in memory across tab switches without writing to storage.
  document.addEventListener("visibilitychange", () => {
    refreshSubmitState();
  });

  refreshSubmitState();
  void load();
}
