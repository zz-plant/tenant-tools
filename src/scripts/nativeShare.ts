/*
 * "Share another way" buttons: open the phone's share sheet with the message and link,
 * or copy them when the browser has no share sheet. The link never includes the key.
 */
import { cleanShareLink, withLink } from "../lib/shareLinks";

const setStatus = (button: HTMLElement, message: string) => {
  const status = button.closest(".building-share, .share-checklist")?.querySelector("[data-native-share-status]");
  if (status) {
    status.textContent = message;
  }
};

document.querySelectorAll<HTMLButtonElement>("[data-native-share]").forEach((button) => {
  button.addEventListener("click", async () => {
    const text = button.dataset.shareText || "";
    const link = button.dataset.shareLink || cleanShareLink(window.location.origin, window.location.pathname);
    const message = withLink(text, link);
    try {
      if (navigator.share) {
        await navigator.share({ text: message });
        setStatus(button, "Shared. Only residents with the key can open the list.");
        return;
      }
      await navigator.clipboard.writeText(message);
      setStatus(button, "Message copied. Paste it in the group chat.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setStatus(button, "That didn't share. Copy the link from the address bar.");
    }
  });
});
