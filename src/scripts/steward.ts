/*
 * Steward tools page: issue or remove building keys, and run the emergency wipe in batches.
 * The steward key travels in the httpOnly cookie, never in this script.
 */

import { parseBuildingLines } from "../lib/buildingLines";

const tools = document.querySelector<HTMLElement>("[data-steward-tools]");
const stewardStatus = document.querySelector<HTMLElement>("[data-steward-status]");
const newKeyBox = document.querySelector<HTMLElement>("[data-new-key]");

const setStatus = (element: HTMLElement | null, message: string) => {
  if (element) {
    element.textContent = message;
  }
};

const postJson = async (url: string, method: "POST" | "DELETE" | "PATCH", body: unknown) => {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error || "That didn't work. Check the steward key and try again.");
  }
  return payload;
};

const showNewKey = (building: string, key: string, checkCode: string) => {
  if (!newKeyBox) {
    return;
  }
  const link = `${window.location.origin}/buildings/${encodeURIComponent(building)}?key=${encodeURIComponent(key)}`;
  newKeyBox.hidden = false;
  newKeyBox.querySelector("[data-new-key-building]")!.textContent = building;
  newKeyBox.querySelector("[data-new-key-value]")!.textContent = key;
  newKeyBox.querySelector("[data-new-key-check]")!.textContent = checkCode;
  newKeyBox.querySelector("[data-new-key-link]")!.textContent = link;
  newKeyBox.querySelector("[data-copy-new-key]")?.addEventListener("click", () => navigator.clipboard.writeText(key));
  newKeyBox.querySelector("[data-copy-new-link]")?.addEventListener("click", () => navigator.clipboard.writeText(link));
  newKeyBox.scrollIntoView({ behavior: "smooth", block: "center" });
};

const newKeysBox = document.querySelector<HTMLElement>("[data-new-keys]");

type IssuedKey = { building: string; key: string; checkCode: string; listed: boolean };

const residentLink = (building: string, key: string) =>
  `${window.location.origin}/buildings/${encodeURIComponent(building)}?key=${encodeURIComponent(key)}`;

/** Several new keys in one table. Built with text nodes, so a building name cannot add markup. */
const showNewKeys = (issued: IssuedKey[]) => {
  if (!newKeysBox) {
    return;
  }
  const rows = newKeysBox.querySelector<HTMLElement>("[data-new-keys-rows]");
  newKeysBox.querySelector("[data-new-keys-count]")!.textContent = String(issued.length);
  rows?.replaceChildren(
    ...issued.map((entry) => {
      const row = document.createElement("tr");
      [entry.building, entry.key, entry.checkCode, entry.listed ? "Listed" : "Not listed"].forEach((value, index) => {
        const cell = document.createElement(index === 0 ? "th" : "td");
        if (index === 0) {
          cell.setAttribute("scope", "row");
        }
        cell.textContent = value;
        row.append(cell);
      });
      return row;
    })
  );
  const allText = issued
    .map((entry) => `${entry.building}\nKey: ${entry.key}\nResident link: ${residentLink(entry.building, entry.key)}`)
    .join("\n\n");
  const copyButton = newKeysBox.querySelector<HTMLButtonElement>("[data-copy-new-keys]");
  if (copyButton) {
    copyButton.onclick = () => void navigator.clipboard.writeText(allText);
  }
  newKeysBox.hidden = false;
  newKeysBox.scrollIntoView({ behavior: "smooth", block: "center" });
};

const issueKeys = async (buildings: string[], listed: boolean) => {
  setStatus(stewardStatus, `Issuing ${buildings.length} new keys...`);
  try {
    const result = await postJson("/api/steward/keys", "POST", { buildings, listed });
    const issued = (result.issued ?? []) as IssuedKey[];
    const skipped = (result.skipped ?? []) as string[];
    const skippedNote =
      skipped.length > 0 ? ` These already have a key and did not change: ${skipped.join(", ")}.` : "";
    if (issued.length === 0) {
      setStatus(stewardStatus, `No new buildings.${skippedNote}`);
      return;
    }
    setStatus(stewardStatus, `New keys issued for ${issued.length} buildings. Copy them now. You won't see them again.${skippedNote}`);
    showNewKeys(issued);
  } catch (error) {
    setStatus(stewardStatus, error instanceof Error ? error.message : "We couldn't issue the keys. Try again.");
  }
};

const issueKey = async (building: string) => {
  setStatus(stewardStatus, "Issuing a new key...");
  try {
    const result = await postJson("/api/steward/keys", "POST", { building });
    setStatus(stewardStatus, `New key issued for ${result.building}. Copy it. After 5 minutes, reload the page and compare the check code.`);
    showNewKey(result.building, result.key, result.checkCode);
  } catch (error) {
    setStatus(stewardStatus, error instanceof Error ? error.message : "We couldn't issue a key. Try again.");
  }
};

if (tools) {
  tools.querySelectorAll<HTMLButtonElement>("[data-issue-key]").forEach((button) => {
    button.addEventListener("click", () => {
      const building = button.dataset.issueKey || "";
      if (window.confirm(`Issue a new key for ${building}? The current key will stop working.`)) {
        void issueKey(building);
      }
    });
  });

  tools.querySelectorAll<HTMLButtonElement>("[data-remove-key]").forEach((button) => {
    button.addEventListener("click", async () => {
      const building = button.dataset.removeKey || "";
      if (!window.confirm(`Remove the key issued here for ${building}? The deploy-settings key, if any, will work again.`)) {
        return;
      }
      try {
        await postJson("/api/steward/keys", "DELETE", { building });
        setStatus(stewardStatus, "Key removed. Reloading...");
        window.location.reload();
      } catch (error) {
        setStatus(stewardStatus, error instanceof Error ? error.message : "We couldn't remove the key. Try again.");
      }
    });
  });

  tools.querySelectorAll<HTMLButtonElement>("[data-set-listed]").forEach((button) => {
    button.addEventListener("click", async () => {
      const building = button.dataset.setListed || "";
      const listed = button.dataset.listed === "true";
      const question = listed
        ? `Show ${building} in the public building menu? Anyone who opens the home page will see it.`
        : `Hide ${building} from the public building menu? Residents with the key still see it.`;
      if (!window.confirm(question)) {
        return;
      }
      try {
        await postJson("/api/steward/keys", "PATCH", { building, listed });
        setStatus(stewardStatus, "Saved. Reloading...");
        window.location.reload();
      } catch (error) {
        setStatus(stewardStatus, error instanceof Error ? error.message : "We couldn't save the change. Try again.");
      }
    });
  });

  tools.querySelector<HTMLFormElement>("[data-add-buildings]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const text = (form.elements.namedItem("buildings") as HTMLTextAreaElement | null)?.value ?? "";
    const listed = Boolean((form.elements.namedItem("listed") as HTMLInputElement | null)?.checked);
    const buildings = parseBuildingLines(text);
    if (buildings.length === 0) {
      setStatus(stewardStatus, "Add at least one street address.");
      return;
    }
    if (buildings.length > 20) {
      setStatus(stewardStatus, "Add at most 20 buildings at a time.");
      return;
    }
    if (window.confirm(`Add ${buildings.length} buildings and issue a key for each? A building that already has a key keeps its key.`)) {
      void issueKeys(buildings, listed);
    }
  });

  tools.querySelector<HTMLFormElement>("[data-add-building]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = (event.currentTarget as HTMLFormElement).elements.namedItem("building") as HTMLInputElement | null;
    const building = input?.value.trim() ?? "";
    if (building) {
      void issueKey(building);
    }
  });
}

const wipeForm = document.querySelector<HTMLFormElement>("[data-wipe-form]");
const wipeStatus = document.querySelector<HTMLElement>("[data-wipe-status]");

wipeForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const building = (wipeForm.elements.namedItem("building") as HTMLSelectElement).value;
  const confirm = (wipeForm.elements.namedItem("confirm") as HTMLInputElement).value;
  if (!building || confirm !== building) {
    setStatus(wipeStatus, "Type the building name exactly to confirm.");
    return;
  }
  if (!window.confirm(`Delete all data for ${building}? This cannot be undone.`)) {
    return;
  }
  const submit = wipeForm.querySelector<HTMLButtonElement>("button[type=submit]");
  if (submit) {
    submit.disabled = true;
  }
  let total = 0;
  let emptySteps = 0;
  try {
    // Each step deletes a few records. KV listings can lag, so stop after several empty steps.
    for (let step = 0; step < 500 && emptySteps < 3; step += 1) {
      const result = await postJson("/api/steward/wipe", "POST", { building, confirm });
      total += result.deleted;
      setStatus(wipeStatus, `Deleted ${total} records so far...`);
      if (!result.remaining) {
        setStatus(wipeStatus, `Done. Deleted ${total} records for ${building}. Now issue a new key.`);
        return;
      }
      emptySteps = result.deleted === 0 ? emptySteps + 1 : 0;
    }
    setStatus(wipeStatus, `Deleted ${total} records. Some may take a minute to clear. Run the wipe again to finish.`);
  } catch (error) {
    setStatus(wipeStatus, error instanceof Error ? error.message : "The wipe stopped. Run it again.");
  } finally {
    if (submit) {
      submit.disabled = false;
    }
  }
});

export {};
