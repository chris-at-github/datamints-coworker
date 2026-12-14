// Converts the Markdown of a requirement to the HTML Odoo's editor writes
// itself, so checklists stay checkable and the text stays editable in Odoo,
// and Odoo's HTML back to Markdown for Claude Code.
import { Marked, type Token, type Tokens } from "marked";
import TurndownService from "turndown";

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Odoo's markup, taken from tickets edited in Odoo 19: a checklist is
// <ul class="o_checklist">, a checked item has "o_checked"; a nested list sits
// in the item after the item's text, which is wrapped in a <div>.
const odooMarked = new Marked({
  gfm: true,
  renderer: {
    list(token: Tokens.List): string {
      const isChecklist = token.items.some((item) => item.task);
      const tag = token.ordered && !isChecklist ? "ol" : "ul";
      const items = token.items.map((item) => this.listitem(item)).join("");

      return `<${tag}${isChecklist ? ' class="o_checklist"' : ""}>${items}</${tag}>`;
    },
    listitem(item: Tokens.ListItem): string {
      // The checkbox is its own token; the class of the <li> replaces it.
      const tokens = item.tokens.filter((token) => token.type !== "checkbox");
      const nested = tokens.filter((token): token is Tokens.List => token.type === "list");
      const text = tokens
        .filter((token) => token.type !== "list")
        .map((token: Token) =>
          // Paragraphs of loose lists would add margins inside the item.
          token.type === "paragraph" || token.type === "text"
            ? this.parser.parseInline((token as Tokens.Paragraph | Tokens.Text).tokens ?? [])
            : this.parser.parse([token]),
        )
        .join("<br>");
      const classes = [
        item.task && item.checked ? "o_checked" : "",
        item.task && item.checked && nested.length > 0 ? "o_checked_has_nested_list" : "",
      ].filter(Boolean);
      const classAttribute = classes.length > 0 ? ` class="${classes.join(" ")}"` : "";

      if (nested.length === 0) {
        return `<li${classAttribute}>${text}</li>`;
      }

      return `<li${classAttribute}><div>${text}</div>${nested.map((list) => this.list(list)).join("")}</li>`;
    },
    // HTML typed into the Markdown is shown as text, not interpreted.
    html({ text }: Tokens.HTML | Tokens.Tag): string {
      return escapeHtml(text);
    },
  },
});

// The classes Odoo's editor gives a table, so it gets borders in Odoo.
const ODOO_TABLE_CLASS = "table table-bordered o_table";

export function markdownToOdooHtml(markdown: string): string {
  // Raw HTML is escaped above, so every <table> is a Markdown table.
  return odooMarked.parse(markdown.trim(), { async: false }).replaceAll("<table>", `<table class="${ODOO_TABLE_CLASS}">`);
}

// The original text below a heading, as text and not as Markdown, since an
// email can contain "*" or "#". Lines are trimmed and runs of empty lines
// collapse into one paragraph break, so emails do not produce large gaps.
export function originalToOdooHtml(heading: string, rawText: string): string {
  const paragraphs = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join("\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`);

  return `<h2>${escapeHtml(heading)}</h2>${paragraphs.join("")}`;
}

// Odoo HTML to Markdown, the way back of markdownToOdooHtml: checklist items
// become "- [ ]" or "- [x]", lists and links stay. Simple tables become
// Markdown tables; other tables stay HTML, since Markdown tables cannot hold
// lists or line breaks in cells.
const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });

turndown.keep(["table"]);

// Inline elements a cell of a Markdown table can hold.
const INLINE_TAGS = new Set(["A", "B", "CODE", "DEL", "EM", "FONT", "I", "S", "SPAN", "STRONG", "SUB", "SUP", "U"]);

const isInline = (element: Element): boolean =>
  INLINE_TAGS.has(element.nodeName) && Array.from(element.children).every(isInline);

// A cell with inline content only, optionally wrapped in one paragraph like
// Odoo's editor writes it.
function isSimpleCell(cell: Element): boolean {
  if (cell.getAttribute("colspan") || cell.getAttribute("rowspan")) {
    return false;
  }

  const children = Array.from(cell.children);
  const [paragraph] = children;
  const onlyParagraph =
    children.length === 1 &&
    paragraph.nodeName === "P" &&
    Array.from(cell.childNodes).every((child) => child === paragraph || !child.textContent?.trim());

  return Array.from(onlyParagraph ? paragraph.children : children).every(isInline);
}

// A table a Markdown table can show: a header row of <th>, then rows of <td>
// with the same number of cells, inline content only and no nested table.
function isSimpleTable(table: Element): boolean {
  if (table.querySelector("table")) {
    return false;
  }

  const [header, ...rows] = Array.from(table.querySelectorAll("tr")).map((row) => Array.from(row.children));

  return (
    header !== undefined &&
    header.length > 0 &&
    header.every((cell) => cell.nodeName === "TH" && isSimpleCell(cell)) &&
    rows.every((cells) => cells.length === header.length && cells.every((cell) => cell.nodeName === "TD" && isSimpleCell(cell)))
  );
}

const toTableCell = (cell: Element) =>
  turndown.turndown(cell.innerHTML).replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|").trim();

turndown.addRule("simple-table", {
  filter: (node) => node.nodeName === "TABLE" && isSimpleTable(node),
  replacement: (_content, node) => {
    const [header, ...rows] = Array.from((node as Element).querySelectorAll("tr")).map(
      (row) => `| ${Array.from(row.children).map(toTableCell).join(" | ")} |`,
    );
    const separator = `|${" --- |".repeat((node as Element).querySelector("tr")?.children.length ?? 0)}`;

    return `\n\n${[header, separator, ...rows].join("\n")}\n\n`;
  },
});

const hasClass = (node: Node | null, name: string) => (node as HTMLElement | null)?.classList?.contains(name) === true;
const lineEnd = (node: Node) => (node.nextSibling ? "\n" : "");

// Odoo's editor also writes a nested list as its own <li class="oe-nested">
// next to the items instead of inside one; it is indented without a marker.
turndown.addRule("nested-list-item", {
  filter: (node) => node.nodeName === "LI" && hasClass(node, "oe-nested"),
  replacement: (content, node) => `    ${content.trim().replace(/\n/g, "\n    ")}${lineEnd(node)}`,
});

turndown.addRule("checklist-item", {
  filter: (node) => node.nodeName === "LI" && hasClass(node.parentNode, "o_checklist") && !hasClass(node, "oe-nested"),
  replacement: (content, node) => {
    const checkbox = hasClass(node, "o_checked") ? "[x]" : "[ ]";
    // Odoo wraps the text of an item with a nested list in a <div>; the blank
    // line it produces goes, and nested lines are indented below the item.
    const text = content.trim().replace(/\n{2,}/g, "\n").replace(/\n/g, "\n    ");

    return `- ${checkbox} ${text}${lineEnd(node)}`;
  },
});

turndown.addRule("strikethrough", {
  filter: ["del", "s"],
  replacement: (content) => `~~${content}~~`,
});

export function odooHtmlToMarkdown(html: string | false | null | undefined): string {
  // Odoo answers an empty html field as false.
  return html ? turndown.turndown(html).trim() : "";
}

const STYLE_LOSSES: [RegExp, string][] = [
  [/(^|;)\s*(color|background(-color)?)\s*:/i, "colored or highlighted text"],
  [/(^|;)\s*font-size\s*:/i, "font sizes"],
  [/(^|;)\s*text-align\s*:/i, "text alignment"],
];

// What writing the field back as Markdown would lose, e.g. ["2 images (size
// and layout)", "colored or highlighted text"]; empty if the round trip
// through Markdown keeps it. Layout styles of pasted emails (width, margins)
// are left out, since they do not change what the text says.
export function findFormattingLoss(html: string | false | null | undefined): string[] {
  if (!html) {
    return [];
  }

  const losses: string[] = [];
  const tables = (odooHtmlToMarkdown(html).match(/<table[\s>]/g) ?? []).length;
  // An image keeps its source, but not its size and classes.
  const images = (html.match(/<img\s[^>]*>/gi) ?? []).filter((tag) => /\s(class|style|width|height)=/i.test(tag)).length;
  const styles = [
    ...Array.from(html.matchAll(/\sstyle="([^"]*)"/gi), (match) => match[1]),
    ...Array.from(html.matchAll(/<font\s[^>]*\b(color|size)=/gi), (match) => (match[1].toLowerCase() === "color" ? "color:" : "font-size:")),
  ];

  if (tables > 0) {
    losses.push("tables with lists, line breaks or merged cells (written back as text)");
  }

  if (images > 0) {
    losses.push(`${images} ${images === 1 ? "image" : "images"} (size and layout)`);
  }

  for (const [pattern, loss] of STYLE_LOSSES) {
    if (styles.some((style) => pattern.test(style))) {
      losses.push(loss);
    }
  }

  if (/<u[\s>]/i.test(html)) {
    losses.push("underlined text");
  }

  return losses;
}
