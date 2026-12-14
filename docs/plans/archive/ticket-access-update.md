# Update Released Tickets

## Context & Goal

Today `ticket_access_update_subtask` changes title, description and internal
description only of subtasks created through the Co-Worker. Claude Code
should be able to revise these fields of **every** released ticket (helpdesk
ticket, project task, subtask). Existing text is respected: structure and
wording stay, Claude Code adds and corrects specific parts and deletes
content only after asking the user. The user approves every change before
it is written; this is an instruction to Claude Code, not a review step in
the app.

Odoo stores the fields as HTML, Claude Code reads and writes Markdown. Since
foreign tickets can hold formatting that does not survive this round trip,
the tool warns before such a loss and keeps the previous HTML for a day, so
Claude Code can restore it after a mistake.

## Non-Goals

- Other fields (deadline, priority, tags, assignees, stage as a field).
- A review or approval step in the Co-Worker UI; the approval happens in
  the Claude Code session.
- A diff view or a restore button in the UI.
- Changes to Ticket Forge: after an edit, "Transfer again" shows the known
  conflict and nothing else.
- Notifications beyond the log entry.
- A separate rules file; the subtask rules are extended.

## Acceptance Criteria

1. `ticket_access_update` changes title, description and internal
   description of every actively released ticket (helpdesk ticket, task,
   subtask). Only changed fields are passed. Without an active release the
   call is refused.
2. Server instructions and tool description tell Claude Code to read the
   ticket first, show the change to the user and write only after the
   user's approval. It revises existing text instead of replacing it and
   deletes only after asking.
3. If a field changed in Odoo since the last `ticket_access_read`, the write
   is refused with a hint to read again.
4. If formatting would be lost (tables, images, styles), the first call is
   refused with the affected elements; Claude Code asks the user and sends
   the change again with an explicit confirmation.
5. Every change appears in the log of the release with the changed fields.
   The previous text is kept for at most one day and deleted afterwards.
6. The stage changes like with a note: a ticket in an early stage moves to
   "In Bearbeitung"; from "Warten auf Kundeninfo" or "Zur Abnahme" only with
   `resumeWork`, after asking the user.
7. Subtasks created through the Co-Worker can still be changed; the old tool
   is renamed.
8. A ticket from Ticket Forge shows the known conflict on "Transfer again"
   after an edit; nothing else changes there.
9. Guide `claude-code-mcp.md` and the rules are updated, lint passes, and a
   real test against Odoo succeeds (helpdesk ticket, task, conflict case,
   warning case).

## Open Decisions

- **Rename:** `ticket_access_update_subtask` becomes `ticket_access_update`
  (answer 5). Old log entries keep their tool name. The ownership check
  against the log goes away.
- **Log entry of an update:** it must not set `odooModel = "project.task"`,
  since `ticket_access_read` marks tasks with such entries as "created
  through Co-Worker". The changed fields go into `detail`.
- **Conflict check (answer 6):** `ticket_access_read` stores a hash of the
  raw HTML of title, description and internal description per release.
  `ticket_access_update` reads the fields again and refuses if a field it
  changes differs from the stored hash or no read was stored. After a
  successful write the hashes are set to the new values, so further updates
  need no new read. Rejected: Odoo's `write_date`, since notes and stage
  changes of the Co-Worker itself change it too; a version token passed by
  Claude Code, since it adds a parameter that can be forgotten.
- **Formatting loss (answers 3, 5):** a detector lists elements of the
  current HTML that the Markdown round trip drops: images, video/iframes,
  `style` attributes (colors, alignment), `<u>`/`<font>` and tables that
  cannot become a Markdown table. `ticket_access_read` marks affected fields
  in the Markdown; `ticket_access_update` refuses such a field unless
  `acceptFormattingLoss: true` is passed. The detector runs on the current
  Odoo value, not on Claude Code's text.
- **Tables (answer 4):** today turndown keeps tables as HTML, and
  `markdownToOdooHtml` escapes HTML, so a written-back table turns into
  text. Simple tables (cells without lists or line breaks) are read as GFM
  tables and written as `<table class="table table-bordered">` like Odoo's
  editor; other tables stay a warning case. Ticket Forge only writes through
  `markdownToOdooHtml`, where Markdown tables were already rendered as
  tables; the added class is the only change there. If the real test shows
  follow-up problems, tables become a warning case only and the conversion
  is noted for later.
- **Previous text (answer 7, 2c):** a new model `TicketAccessRevision` keeps
  the previous raw HTML of the changed fields per update, expiring after 24
  hours; expired revisions are deleted on loading like uploads (no
  scheduler). `ticket_access_read` lists the revisions of the last day (id,
  time, fields). A tool `ticket_access_restore` writes the stored HTML of a
  revision back unchanged, so broken formatting can be fixed losslessly;
  returning Markdown only would lose the formatting a second time. The
  restore follows the same approval instruction and conflict check. It
  creates a revision itself, so it can be undone, and does not change the
  stage, since it only takes back an update.
- **Stage (answer 1a):** `startWork(ticket, resumeWork)` like
  `ticket_access_add_note`.
- **Rules (answer 6 of round 2):** `prompts/ticket-access/subtask.md` gets a
  section "Bestehende Tickets überarbeiten"; the rules tool description no
  longer speaks of subtasks only. The tool name `ticket_access_subtask_rules`
  stays.
- **Helpdesk fields:** `helpdesk.ticket` uses `name`, `description` and
  `internal_description` like tasks (already read so), so one write function
  covers both models.

## Checklist

### HTML conversion

- [x] Detector for formatting lost by the round trip (images, media, styles, `<u>`/`<font>`, complex tables)
- [x] Simple tables: turndown to GFM, `markdownToOdooHtml` with Odoo's table class; complex tables stay HTML
- [x] Check with real ticket HTML from Odoo (table, image, colored text)

### Data

- [x] Schema: read hashes per release, model `TicketAccessRevision` with expiry; migration
- [x] Repository: store hashes on read, compare on write, create, list and clean up revisions

### Odoo writing

- [x] Generalize `updateTask` to `updateTicket` for `helpdesk.ticket` and `project.task`, plus writing raw HTML for a restore
- [x] Read the current raw values of the three fields for conflict check and revision

### MCP tools

- [x] `ticket_access_read`: store hashes, mark fields with formatting loss, list revisions of the last day
- [x] Rename to `ticket_access_update`: every active release, conflict check, warning with `acceptFormattingLoss`, revision, stage via `startWork`/`resumeWork`, log detail without `project.task`
- [x] `ticket_access_restore`: revision of this release, conflict check, write raw HTML, log entry
- [x] Server instructions: approval before every write, revise instead of replace, delete only after asking, restore

### Rules and docs

- [x] `subtask.md`: section "Bestehende Tickets überarbeiten", rules tool description
- [x] Guide `claude-code-mcp.md`: tool table and description, re-register hint if needed

### Verification

- [x] Lint
- [x] Real test (7445, 5272): helpdesk ticket, task, conflict case, warning case, restore, stage change, revision expiry; found and fixed: a write stored the hashes of unwritten fields and cleared their conflict
- [x] Real test: own subtask (tested by the user in another session)
- [x] Ticket Forge ticket: "Transfer again" shows the conflict after an edit (tested by the user)
