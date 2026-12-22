/*
 * The words of a web page, one line per block, so two copies can be compared.
 * Menus, scripts, and layout are left out: they change without the rule changing.
 */

const MAX_HTML = 2_000_000;
const dropped = /<(script|style|noscript|svg|nav|header|footer|template|iframe|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const blockEdge = /<\/?(?:p|div|li|ul|ol|h[1-6]|br|tr|td|th|table|section|article|dd|dt|dl|blockquote)\b[^>]*>/gi;

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

const decode = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] !== "#") {
      return entities[name.toLowerCase()] ?? whole;
    }
    const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

export const pageLines = (html: string): string[] => {
  const page = html.slice(0, MAX_HTML).replace(/<!--[\s\S]*?-->/g, "");
  const main = /<main\b[^>]*>([\s\S]*)<\/main\s*>/i.exec(page)?.[1];
  const body = main ?? /<body\b[^>]*>([\s\S]*)/i.exec(page)?.[1] ?? page;
  return decode(body.replace(dropped, "\n").replace(blockEdge, "\n").replace(/<[^>]*>/g, " "))
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
};

const shorten = (line: string) => (line.length > 240 ? `${line.slice(0, 237)}...` : line);

/** Lines in one copy and not in the other. A few are enough to see what moved. */
export const changedLines = (before: string[], after: string[], limit = 4) => {
  const old = new Set(before);
  const now = new Set(after);
  return {
    added: after.filter((line) => !old.has(line)).slice(0, limit).map(shorten),
    removed: before.filter((line) => !now.has(line)).slice(0, limit).map(shorten),
  };
};
