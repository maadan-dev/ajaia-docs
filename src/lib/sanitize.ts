import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "hr",
];

/**
 * Sanitizes rich-text HTML before persisting or rendering imported files.
 * Strips scripts, inline event handlers, and unsafe tags while preserving
 * core Tiptap formatting elements.
 */
export function sanitizeDocumentHtml(dirtyHtml: string): string {
  const cleaned = sanitizeHtml(dirtyHtml || "", {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {},
    disallowedTagsMode: "discard",
  }).trim();

  return cleaned.length > 0 ? cleaned : "<p></p>";
}

/**
 * Produces a short plain-text preview snippet from stored rich-text HTML.
 */
export function extractExcerpt(html: string, maxLength = 140): string {
  const spaced = (html || "").replace(/<\/(p|h[1-6]|li|div|blockquote)>|<br\s*\/?>/gi, " ");
  const plain = sanitizeHtml(spaced, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\s+/g, " ")
    .trim();

  if (!plain) return "Empty document";
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}
