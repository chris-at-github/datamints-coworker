// The description as HTML for the preview on the detail page, in the browser. The transfer's
// converter (src/lib/odoo-html.ts) writes Odoo's checklist classes and imports turndown, so the
// preview uses its own marked instance; checklists keep marked's checkboxes, which EmailPreview styles.
import { Marked } from "marked";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Keeps e.g. "javascript:" out of the page, which renders the HTML.
const SAFE_LINK = /^(https?:|mailto:)/i;

const previewMarked = new Marked({
  gfm: true,
  renderer: {
    // HTML typed into the Markdown is shown as text, like in the transfer.
    html: ({ text }) => escapeHtml(text),
    // false keeps marked's own rendering; unsafe links show their text only.
    link(token) {
      return SAFE_LINK.test(token.href) ? false : this.parser.parseInline(token.tokens);
    },
    // No requests to other hosts from the preview.
    image: ({ text }) => escapeHtml(text),
  },
});

export function descriptionToPreviewHtml(markdown: string): string {
  return previewMarked.parse(markdown.trim(), { async: false });
}
