import { formatResidentReportCount } from "../lib/reportCount";

const dashboardConfig = document.querySelector("[data-dashboard-config]") as HTMLElement | null;
const isStewardMode = dashboardConfig?.dataset.isSteward === "true";

type SubmissionStatus = "open" | "resolved" | "archived";
const statusOrder: SubmissionStatus[] = ["open", "resolved", "archived"];


const updateReportCount = (id: string, nextCount: number) => {
  const countEl = document.querySelector(`[data-report-count="${id}"]`);
  if (countEl) {
    countEl.textContent = formatResidentReportCount(nextCount);
    // Restart the short highlight so the resident sees which count changed.
    countEl.classList.remove("count-bump");
    void (countEl as HTMLElement).offsetWidth;
    countEl.classList.add("count-bump");
  }
};

const setReportStatus = (id: string, message: string, isError = false) => {
  const statusEl = document.querySelector(`[data-report-status="${id}"]`) as HTMLElement | null;
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.style.color = isError ? "var(--color-danger)" : "var(--color-success)";
};

const updateStatusCounts = () => {
  statusOrder.forEach((status) => {
    const group = document.querySelector(`[data-status-group="${status}"]`) as HTMLElement | null;
    if (!group) return;

    const cards = group.querySelectorAll("[data-current-status][data-submission-id]").length;

    const groupCounter = document.querySelector(`[data-status-count="${status}"]`) as HTMLElement | null;
    if (groupCounter) {
      groupCounter.textContent = formatResidentReportCount(cards);
    }

  });
};

const moveCardToStatusGroup = (id: string, nextStatus: SubmissionStatus) => {
  const card = document.querySelector(`[data-current-status][data-submission-id="${id}"]`) as HTMLElement | null;
  const targetGroup = document.querySelector(`[data-status-group="${nextStatus}"]`) as HTMLElement | null;
  if (!card || !targetGroup) {
    updateStatusCounts();
    return;
  }

  const firstCard = targetGroup.querySelector("[data-current-status][data-submission-id]");
  if (firstCard) {
    targetGroup.insertBefore(card, firstCard);
  } else {
    const helper = targetGroup.querySelector(".helper");
    if (helper) {
      helper.remove();
    }
    targetGroup.appendChild(card);
  }

  targetGroup.hidden = false;
  card.dataset.currentStatus = nextStatus;
  updateStatusCounts();
};

document.querySelectorAll("[data-report-button]").forEach((button) => {
  button.addEventListener("click", async () => {
    const id = button.getAttribute("data-submission-id");
    if (!id) return;
    const defaultLabel = button.getAttribute("data-default-label") || "Me too";
    button.setAttribute("disabled", "true");
    button.textContent = "Saving...";
    setReportStatus(id, "Adding you...");
    try {
      const response = await fetch(`/api/submissions/${id}/report`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ increment: 1 }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "That didn't go through. Check your connection and try again.");
      }
      updateReportCount(id, payload.reportCount ?? 0);
      setReportStatus(
        id,
        payload.alreadyReported
          ? "You already tapped “Me too” on this phone."
          : "You're counted. No one can see who tapped."
      );
      button.textContent = "You're counted";
      button.setAttribute("disabled", "true");
    } catch (error) {
      setReportStatus(id, error instanceof Error ? error.message : "That didn't go through. Check your connection and try again.", true);
      button.removeAttribute("disabled");
      button.textContent = defaultLabel;
    }
  });
});

document.querySelectorAll("[data-status-save]").forEach((button) => {
  button.addEventListener("click", async () => {
    const id = button.getAttribute("data-submission-id");
    if (!id || !isStewardMode) return;

    const defaultLabel = button.getAttribute("data-default-label") || "Save";
    const select = document.querySelector(`[data-status-select][data-submission-id="${id}"]`) as HTMLSelectElement | null;
    const note = document.querySelector(`[data-status-note="${id}"]`) as HTMLElement | null;
    const nextStatus = select?.value as SubmissionStatus | undefined;
    const currentCard = document.querySelector(`[data-current-status][data-submission-id="${id}"]`) as HTMLElement | null;
    const currentStatus = currentCard?.dataset.currentStatus as SubmissionStatus | undefined;

    if (!nextStatus) return;
    if (nextStatus === currentStatus) {
      if (note) {
        note.textContent = "It already has this status.";
        note.style.color = "";
      }
      return;
    }

    button.setAttribute("disabled", "true");
    button.textContent = "Saving...";
    if (note) {
      note.textContent = "Saving status...";
      note.style.color = "";
    }

    try {
      const response = await fetch(
        `/api/submissions/${id}/status`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "We couldn't update the status. Try again.");
      }

      moveCardToStatusGroup(id, nextStatus);
      if (note) {
        note.textContent = "Status saved.";
      }
    } catch (error) {
      if (note) {
        note.textContent = error instanceof Error ? error.message : "We couldn't update the status. Try again.";
        note.style.color = "var(--color-danger)";
      }
    } finally {
      button.removeAttribute("disabled");
      button.textContent = defaultLabel;
    }
  });
});

document.querySelectorAll("[data-merge-save]").forEach((button) => {
  button.addEventListener("click", async () => {
    const id = button.getAttribute("data-submission-id");
    if (!id || !isStewardMode) return;
    const select = document.querySelector(`[data-merge-select][data-submission-id="${id}"]`) as HTMLSelectElement | null;
    const note = document.querySelector(`[data-merge-note="${id}"]`) as HTMLElement | null;
    const into = select?.value;
    if (!into) {
      if (note) note.textContent = "Choose the main record first.";
      return;
    }
    if (!window.confirm("Merge this into the main record? Its “Me too” count moves too. You can't undo this here.")) {
      return;
    }
    button.setAttribute("disabled", "true");
    if (note) note.textContent = "Merging...";
    try {
      const response = await fetch(`/api/submissions/${encodeURIComponent(id)}/merge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ into }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload?.error || "We couldn't merge these records. Try again.");
      }
      updateReportCount(into, payload.reportCount ?? 0);
      moveCardToStatusGroup(id, "archived");
      if (note) note.textContent = "Merged. The “Me too” count moved to the main record.";
    } catch (error) {
      if (note) note.textContent = error instanceof Error ? error.message : "We couldn't merge these records. Try again.";
      button.removeAttribute("disabled");
    }
  });
});
