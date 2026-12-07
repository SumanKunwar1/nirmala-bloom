/**
 * Allow-list HTML sanitizer for rich text written in the admin editor.
 *
 * Used twice: when content is pasted into the editor (so Word/Google Docs
 * styling and scripts never get saved) and when the public site renders it
 * (defence in depth — whatever is in the database, only these tags reach a
 * visitor's browser).
 */

const ALLOWED_TAGS = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "H2",
  "H3",
  "H4",
  "BLOCKQUOTE",
  "UL",
  "OL",
  "LI",
  "A",
  "IMG",
  "HR",
]);

/** Tags removed together with everything inside them. */
const DROP_WITH_CONTENT = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "NOSCRIPT",
  "TEMPLATE",
  "META",
  "LINK",
  "TITLE",
  "HEAD",
]);

/** Old/odd tags mapped to their modern equivalent. */
const RENAME: Record<string, string> = { H1: "H2", H5: "H4", H6: "H4", DIV: "P" };

function safeUrl(url: string, allowData = false): string | null {
  const v = url.trim();
  if (!v) return null;
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(v)) return v;
  if (allowData && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(v)) return v;
  // Relative links like "news/story" are fine; anything with a scheme is not.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
  return null;
}

function clean(node: Node, doc: Document): Node[] {
  if (node.nodeType === Node.TEXT_NODE) return [doc.createTextNode(node.textContent ?? "")];
  if (node.nodeType !== Node.ELEMENT_NODE) return [];

  const el = node as Element;
  let tag = el.tagName.toUpperCase();
  if (DROP_WITH_CONTENT.has(tag)) return [];
  tag = RENAME[tag] ?? tag;

  const children = Array.from(el.childNodes).flatMap((c) => clean(c, doc));

  // Unknown tag (span, font, section…) → keep its text, drop the wrapper.
  if (!ALLOWED_TAGS.has(tag)) return children;

  const out = doc.createElement(tag.toLowerCase());
  if (tag === "A") {
    const href = safeUrl(el.getAttribute("href") ?? "");
    if (!href) return children;
    out.setAttribute("href", href);
    if (/^https?:/i.test(href)) {
      out.setAttribute("target", "_blank");
      out.setAttribute("rel", "noopener noreferrer");
    }
  }
  if (tag === "IMG") {
    const src = safeUrl(el.getAttribute("src") ?? "", true);
    if (!src) return [];
    out.setAttribute("src", src);
    out.setAttribute("alt", el.getAttribute("alt") ?? "");
    out.setAttribute("loading", "lazy");
    return [out];
  }
  children.forEach((c) => out.appendChild(c));
  return [out];
}

/** Return a safe HTML string containing only the allowed tags and attributes. */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    // No DOM (build-time render): strip every tag rather than guess.
    return html.replace(/<[^>]*>/g, "");
  }
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const out = doc.createElement("div");
  Array.from(doc.body.childNodes)
    .flatMap((n) => clean(n, doc))
    .forEach((n) => out.appendChild(n));
  return out.innerHTML;
}

/** True when the value contains markup rather than plain text. */
export function looksLikeHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Plain text → paragraphs. Older records were saved from plain text boxes,
 * so a blank line becomes a new paragraph and a single newline a line break.
 */
export function textToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** Anything an admin saved (HTML or plain text) → safe HTML. */
export function toSafeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return looksLikeHtml(value) ? sanitizeHtml(value) : textToHtml(value);
}

/** Visible text only — for excerpts, word counts and "is it empty?" checks. */
export function htmlToText(html: string): string {
  if (!html) return "";
  if (typeof DOMParser === "undefined")
    return html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}
