import type { Finding } from "./pageState";

/** Plain text only. It holds public page addresses and public page text, and nothing about residents. */
export const buildEmail = (findings: Finding[]) => {
  const count = findings.length;
  return {
    subject: `Tenant Tools: ${count === 1 ? "1 thing" : `${count} things`} to check`,
    text: [
      ...findings.flatMap(({ title, url, what, details }, index) => [
        `${index + 1}. ${title}`,
        `   ${what}`,
        ...(details ?? []).map((line) => `   - ${line}`),
        `   ${url}`,
        "",
      ]),
      "Nothing on the site was changed. Rules and links are in src/data/rules.",
      "You get this email only when something new needs a look.",
    ].join("\n"),
  };
};

export const buildFirstEmail = (pageCount: number) => ({
  subject: "Tenant Tools: the weekly check is on",
  text: [
    `Tenant Tools now checks ${pageCount} links and rule pages, each one once a week.`,
    "This email shows that email works. The next one comes only when a link breaks, a rule page changes, or a release is not live.",
    "In the first week you may also get a note about rule pages that cannot be compared.",
  ].join("\n"),
});
