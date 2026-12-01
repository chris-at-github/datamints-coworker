// The format of customer message drafts: simple Markdown that becomes the
// email body. Shared by the MCP tool, the routes and the preview in the
// browser, so the preview shows exactly what Odoo receives.
import { Marked, type Token } from "marked";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A single line break stays a line break, e.g. between "Viele Grüße" and the
// name; in plain Markdown it would become a space.
const messageMarked = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // Refused by the check anyway; escaped in case a preview shows it first.
    html: ({ text }) => escapeHtml(text),
  },
});

// Token types that make sense in an email; "space" is a blank line.
const ALLOWED_TOKENS = new Set(["paragraph", "space", "text", "list", "list_item", "strong", "em", "link", "br", "escape"]);

const REFUSAL_NAMES: Record<string, string> = {
  heading: "headings",
  code: "code blocks",
  codespan: "inline code",
  table: "tables",
  blockquote: "quotes",
  hr: "horizontal rules",
  html: "HTML",
  image: "images",
  del: "strikethrough",
  checkbox: "checklists",
  "unsafe-link": "links other than http, https or mailto",
};

// Also keeps e.g. "javascript:" out of the preview, which renders the HTML.
const SAFE_LINK = /^(https?:|mailto:)/i;

function collectTypes(tokens: Token[], types: Set<string>): void {
  for (const token of tokens) {
    // A task list item carries its checkbox as a flag in some marked versions.
    types.add("task" in token && token.task ? "checkbox" : token.type);

    if (token.type === "link" && !SAFE_LINK.test(token.href)) {
      types.add("unsafe-link");
    }

    if ("tokens" in token && Array.isArray(token.tokens)) {
      collectTypes(token.tokens, types);
    }

    if (token.type === "list") {
      collectTypes(token.items, types);
    }
  }
}

// What the draft uses beyond paragraphs, line breaks, lists, bold and links;
// an empty list means the format is fine.
export function findFormatProblems(markdown: string): string[] {
  const types = new Set<string>();

  collectTypes(messageMarked.lexer(markdown), types);

  return [...types].filter((type) => !ALLOWED_TOKENS.has(type)).map((type) => REFUSAL_NAMES[type] ?? type);
}

// The reason a draft cannot be saved, or null.
export function checkMessage(markdown: string): string | null {
  if (!markdown.trim()) {
    return "The message is empty.";
  }

  const problems = findFormatProblems(markdown);

  return problems.length > 0
    ? `Customer messages allow paragraphs, line breaks, lists, bold and links only; remove: ${problems.join(", ")}.`
    : null;
}

export function messageToHtml(markdown: string): string {
  return messageMarked.parse(markdown.trim(), { async: false });
}
