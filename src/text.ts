/**
 * Atera stores comment and description text as HTML. An unescaped `<word>` (a placeholder
 * such as `<server>`, which models write all the time) is taken for an unknown tag that
 * never closes: Atera drops it and everything after it, and still answers 2xx.
 */
export function toAteraText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Single pass, so `&amp;lt;` becomes `&lt;` and not `<`. Unknown entities are left as they are. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[name.toLowerCase()] ?? match;
  });
}

/**
 * Comment text as a person reads it: entities decoded, Atera's `\n\r` line ends turned
 * into `\n`, runs of blank lines (common in comments that came in by email) collapsed.
 */
export function fromAteraText(text: string): string {
  return decodeEntities(text)
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Longest comment text returned by list_ticket_comments: keeps a few comments per result. */
export const COMMENT_TEXT_MAX = 8_000;

export function readableComment(text: string, max = COMMENT_TEXT_MAX): string {
  const clean = fromAteraText(text);
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}… [cut: ${max} of ${clean.length} characters shown]`;
}
