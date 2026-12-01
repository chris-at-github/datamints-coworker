# Ticket Access

## Context & Goal

Claude Code (later possibly other MCP clients) gets access to single Odoo
tickets that the user has released explicitly. The user releases a ticket in a
new area of the Co-Worker after Claude Code has asked for access (e.g. because
it found "O-8797" in a commit). Claude Code talks to the
Co-Worker through MCP; the Co-Worker talks to Odoo through the existing JSON-2
API and checks every call against the releases.

With a release, Claude Code can read the ticket with its comments, internal
notes, attachments and subtasks, write internal notes, create subtasks and
upload small files. Rules for writing comments and subtasks live in prompt
files.

The feature is split into five work packages, each with its own section of
the checklist and its own commits:

1. Releases and reading (this document's acceptance criteria)
2. Comments
3. Notifications
4. Subtasks
5. Files

Packages 2–5 get their acceptance criteria before they start; the decisions
already made for them are recorded below.

All five packages are done (December 2026). Later work, e.g. the reworked
overview and the anchor link from notifications, gets its own plan.

## Non-Goals

- An Odoo MCP server: Odoo is reached through the JSON-2 API only.
- Releases by Claude Code itself: there is no tool that grants access.
- Messages to followers or customers: comments are internal notes only.
- Changing or deleting Odoo records that were not created through the MCP
  interface (according to the log), including records of other Odoo users.
- Subtasks of helpdesk tickets and subtasks of subtasks (one level only).
- Tags, assignees, stage, priority or deadline set by Claude Code.
- A technical confirmation step before writes: asking first is an instruction
  to Claude Code, not enforced by the app (answer B).
- Web Push without an open Co-Worker tab (answer A).
- Expiring releases: a release lasts until the user revokes it.
- Releasing a ticket up front in the Co-Worker without a request by Claude
  Code; not needed for now.
- Per-client tokens; today there is only Claude Code.
- A marker like "created with Claude": everything appears under the user's
  name in Odoo.

## Acceptance Criteria

Work package 1 (releases and reading):

1. A separate area in the sidebar lists the releases with ticket number,
   title, type, status (pending / active / revoked), release date and date of
   the last communication. A subtask is its own entry with a link to its
   parent ticket.
2. Claude Code can request a release for a ticket number through the MCP
   server, with or without prefix ("O-8793" or "8793"). The request shows as
   pending.
3. If the number is ambiguous (helpdesk ticket and project task), the user
   chooses the right ticket when granting the release.
4. A pending request triggers a browser notification as long as a Co-Worker
   tab is open; the sidebar shows the number of pending requests.
5. Without an active release every ticket tool refuses with a clear error
   message. Claude Code has no tool that grants a release.
6. With an active release a read tool returns as Markdown: title, description,
   internal description, comments and internal notes (without system
   messages), the list of attachments (name, type, size) and the subtasks
   (number, title, stage).
7. The user can revoke a release manually; every further access fails
   immediately. Every release stands on its own, subtasks included.
8. Every MCP call of the area is logged with time, tool, ticket, result, error
   and the ids of created Odoo records (the basis for "change or delete own
   records only" in packages 2 and 4). Every call updates the date of the last
   communication; the log shows on the detail page of the release.
9. A tool `list_ticket_access` shows Claude Code the active releases.
10. A guide in `docs/guides/` describes the setup in Claude Code; lint passes.

Work package 2 (comments):

1. A tool `ticket_access_comment_rules` returns the rules from
   `prompts/ticket-access/comment.md`.
2. With an active release, `ticket_access_add_note` posts an internal note
   (note subtype) on the ticket; it does not reach followers or customers,
   including by email.
3. Claude Code writes Markdown; it is converted to HTML for Odoo, so lists,
   links, code and headings show correctly there. Read back with
   `ticket_access_read`, the note matches the original in content.
4. Without an active release the tool refuses with a clear error message and
   the refusal is logged (as in package 1).
5. Every call is logged; on success with the Odoo model and message id, and
   the detail page of the release links to the note in Odoo.
6. `ticket_access_read` returns the Odoo id of every message and marks notes
   created through the interface.
7. Empty text or whitespace only is refused without calling Odoo.
8. The server instructions and the guide `claude-code-mcp.md` describe the new
   tools; lint passes.

Work package 3 (notifications):

1. Every new request gets its own browser notification; several requests are
   not combined and none replaces another.
2. The notification title is "Ticket Access"; the text names number and
   title, e.g. "7052: CP Test".
3. For an ambiguous number the text names all titles: "7052: CP Test /
   Other title (2 matching tickets)".
4. Every request is notified at most once: no notification if a poll brings
   nothing new; no new notification for requests already pending after a
   page reload. With several Co-Worker tabs open, each tab may notify the
   same request (accepted, see Open Decisions).
5. A click on the notification brings the Co-Worker tab to the front and
   opens the overview `/ticket-access` (as before, without an anchor).
6. The sidebar badge still shows the number of pending requests and updates
   every 3 seconds (15 seconds until package 3).
7. Without the notification permission nothing changes compared to today
   (badge only).
8. The guide `claude-code-mcp.md` describes the new behavior; lint passes.

Work package 4 (subtasks):

1. A tool `ticket_access_subtask_rules` returns the rules from
   `prompts/ticket-access/subtask.md`.
2. With an active release of a project task, `ticket_access_create_subtask`
   creates a subtask with title, description and internal description; the
   descriptions are passed as Markdown and show correctly formatted in Odoo.
3. The other fields come from the project defaults like in Ticket Forge, with:
   assignees empty, stage the first stage of the project, priority from the
   parent task, "In Projekt anzeigen" (`display_in_project`) checked, and the
   deadline of the parent task if it lies in the future, otherwise today + 7
   calendar days (end of day).
4. The tool refuses with a clear error message if the parent is a helpdesk
   ticket, is itself a subtask, has no active release, or the title is
   empty; every refusal is logged.
5. The new subtask gets an active release with a reference to the release of
   the parent task, without a notification; it shows in the overview with a
   link to the parent release, and revoking the parent leaves it untouched.
6. The log entry on the parent release links the new task in Odoo.
7. `ticket_access_read` marks subtasks created through the interface with
   "created through Co-Worker" (log entries of all releases count).
8. `ticket_access_update_subtask` changes title, description and internal
   description of own subtasks only (according to the log, also after a new
   release); other tasks are refused. Claude Code reads the subtask first and
   revises the existing description instead of replacing it.
9. The server instructions and the guide `claude-code-mcp.md` describe the new
   tools; lint passes.

Work package 5 (files):

1. With an active release, `ticket_access_prepare_upload` returns a one-time
   upload URL for the ticket, valid for 10 minutes. The route takes exactly
   one file (multipart) and answers an upload id, name, type and size; an
   expired or already used URL is refused.
2. Before storing, the route checks the size (at most 5 MB), the extension
   (PNG, JPG/JPEG, WebP, GIF, PDF, CSV, TXT, LOG, JSON, MD, XLSX) and the
   content (signature for images, PDF and XLSX; valid UTF-8 without NUL bytes
   for text); violations are refused with a clear message (400).
3. Uploads that are not attached are deleted one hour after the upload,
   attached ones right after attaching. Without a scheduler, expired uploads
   are removed whenever an upload URL is prepared, a file is uploaded or
   uploads are attached.
4. `ticket_access_add_note` takes optional upload ids and posts **one**
   internal note with the text and all files. An unknown, expired or foreign
   upload id (another ticket) is refused and nothing is created in Odoo.
5. This works for helpdesk tickets, project tasks and own subtasks, each
   through its own release.
6. In the log of the release the entry links the note; every attachment is
   logged as well and links to its download in Odoo.
7. `ticket_access_read_attachment` (number, attachment id) reads only
   attachments of the released ticket, including those of customers or
   colleagues: images up to 5 MB as image content, text files (TXT, LOG, CSV,
   JSON, MD) as text, cut at 100 KB with a hint, everything else (PDF, XLSX,
   files over 5 MB) as metadata only. Without a release it refuses and the
   refusal is logged.
8. `comment.md` adds the rule that a note with files briefly explains what
   the file is and why it was created.
9. The server instructions and the tool descriptions explain the upload with
   `curl`; the guide `claude-code-mcp.md` describes the flow; lint passes.

## Open Decisions

Decided in the requirement analysis:

- **One MCP server, two areas** (answer 2.2): the existing endpoint `/api/mcp`
  keeps serving all tools. The server is renamed from `ticket-forge` to
  `coworker`, because it no longer serves Ticket Forge only; the existing
  Ticket Forge tools keep their names, the new tools get the prefix
  `ticket_access_`. The user re-registers the server once in Claude Code
  (`claude mcp remove ticket-forge`, `claude mcp add … coworker …`).
- **Token:** `TICKET_FORGE_MCP_TOKEN` is renamed to `COWORKER_MCP_TOKEN` along
  with the server; `.env.example` and the guide `claude-code-mcp.md` are
  updated. One token for all tools (answer 17). `TICKET_FORGE_APP_URL`, the
  base of the links in the answers, becomes `COWORKER_APP_URL` for the same
  reason.
- **Instructions:** the server's instructions get a section per area. The
  Ticket Access section tells Claude Code to ask the user before every write
  unless the user asked for that write directly (answer B), and to request a
  release when it finds a ticket number it has no release for. After reading a
  ticket, Claude Code points out contradictions or gaps between the
  description, the internal description and the messages to the customer; a
  hint is enough, there is no separate check tool.
- **Release scope** (answer 1): exactly one ticket. A subtask created through
  the tool gets its own active release with a reference to the parent release
  (answer F); revoking the parent leaves it untouched.
- **Odoo parent ticket** (criterion 1): on granting, the `parent_id` of a
  project task is read and stored as a `Ticket`; the list links it to Odoo.
  The parent release (above) is a separate reference and only exists for
  subtasks created through the tools.
- **No expiry** (answer 2): `grantedAt` and `lastActivityAt` are stored;
  revoking sets `revokedAt`.
- **Permissions** (answer 3): an active release allows everything the tools
  offer; no per-release rights.
- **Number resolution** (answers 5, C): the request tool strips a prefix like
  `O-` and looks up the digits as helpdesk `ticket_ref` and as project task
  id. No match: the tool fails right away and no request is stored. One or two
  matches: a pending request with the candidates; the user picks one when
  granting. A second request for a ticket with a pending or active release
  returns the existing release instead of a new one. The request tool takes
  an optional `type` like the ticket tools, so the helpdesk ticket of a number
  whose task is already released (or vice versa) can still be requested.
- **Ticket tools take the number** as the user or the commit names it; it is
  resolved among the active releases only. If two active releases match the
  same digits, the tool asks for the type.
- **Notification** (answer A): a client component in the sidebar polls the
  number of pending requests every 15 s (3 s since package 3), shows it as a
  badge and shows a browser notification when the number grows. The permission is requested by
  a button in the area, not on page load. Rejected: Web Push with a service
  worker (works without an open tab, but needs VAPID keys and a push
  subscription for a single local user).
- **Area name:** "Ticket Access", route `/ticket-access`, like the English
  names of the other areas.
- **Data model:** `TicketAccess` (ticket, status, requested number,
  candidates as JSON while pending, parent release, requestedAt, grantedAt,
  revokedAt, lastActivityAt) and `TicketAccessLog` (release, tool, ok, error,
  created Odoo model and record id, createdAt). Tickets reuse the `Ticket`
  model through `storeTicket`. The release of a log entry is optional and the
  entry keeps the number as passed, so refused calls without a release are
  logged too (criteria 5 and 8). A refused read is attached to the pending
  request or the last revoked release of the ticket, so the user sees it
  there; otherwise it shows in no release's log.
- **Reading** (answer 6): the read tool loads `name`, `description`,
  `internal_description` and, for tasks, `child_ids` with name and stage;
  chatter messages of type comment/email (system notifications are left
  out), with author, date, internal or public; attachments of the record with
  name, mimetype and size. Odoo HTML is converted to Markdown with `turndown`;
  rejected: plain text without HTML (loses lists and links, which matter for
  a correct assessment). Odoo checklists become `- [ ]`/`- [x]`; tables stay
  HTML (rejected: `turndown-plugin-gfm`, unmaintained and without types, and
  Markdown tables cannot hold lists in cells).

Decided for later packages:

- **Comments** (answer 7): internal notes only (`message_post` with the note
  subtype); changing and deleting only notes created through the interface
  according to the log (answer E).

Decided when package 5 started:

- **Upload outside the model:** a file passed as Base64 in a tool call would
  have to be generated by the model token by token (a 500 KB screenshot is
  about 670,000 characters), so files are uploaded with `curl` instead.
  Rejected: Base64 in the tool call (slow, costly, error-prone); a shared
  directory between host and container (bypasses the release check, needs
  configuration per project).
- **One-time upload URL:** `ticket_access_prepare_upload` is a normal MCP call
  (token, release check) and answers
  `<COWORKER_APP_URL>/api/ticket-access/uploads/<random id>` with the `curl`
  command. The random id is the authorization; it is bound to the release,
  valid for 10 minutes and used once. Rejected: the MCP token as an
  environment variable for `curl` (extra setup, token in the shell) and
  reading it from `~/.claude.json` (token in the session transcript).
- **Storage:** files wait in the Co-Worker, not in Odoo, under
  `tmp/ticket-access-uploads/` (in `.gitignore`); a table `TicketAccessUpload`
  holds the release, the random id, status, name, type, size and the times
  (prepared, uploaded, expires). Odoo only gets the file when it is attached.
- **Cleanup without a scheduler:** expired uploads (URL unused after 10
  minutes, file not attached one hour after the upload) are removed on the
  side whenever an upload is prepared, uploaded or attached. A leftover stays
  until the next of these calls; at most a few files of up to 5 MB.
  Rejected: a timer in the server process (unreliable, the dev server
  restarts on code changes); a cron job (not available).
- **Files only with a note** (answers 2, 3): a file always comes with a new
  internal note that explains it; no plain record attachments and no files
  added to existing notes. `ticket_access_add_note` gets optional upload ids
  instead of a separate tool. Subtasks get files the same way after they are
  created (answer 4). No changing or deleting of attachments (answer 5).
- **Type check** (answer 6): extension and content. Images and PDF by their
  signature; XLSX by the ZIP signature and the entry `xl/workbook.xml`; text
  files (TXT, LOG, CSV, JSON, MD) must be valid UTF-8 without NUL bytes. The
  allowed list replaces the one of answer 13 and adds MD and XLSX.
- **Attaching in Odoo:** `ir.attachment` records are created on the ticket
  with the Base64 content, then `message_post` gets their ids; verified on
  7052 (the note lists the attachment, which stays on the task). `curl` on the
  host trusts the DDEV certificate (mkcert), so the command needs no `-k`.
  `tmp/` is ignored as a whole for temporary files.
- **Reading** (answer 7): a separate tool by attachment id; the attachment
  must belong to the ticket (`res_model`/`res_id`), which covers files of
  messages. Images go out as MCP image content, text cut at 100 KB.
- **Log** (answer 8): besides the entry of the note, one entry per attachment
  (`ir.attachment` and its id) links `/web/content/<id>?download=true`.

Decided when package 4 started:

- **Create and update, no delete:** updating covers title, description and
  internal description. The tool takes the fields to change only; the
  instructions and the tool description tell Claude Code to read the subtask
  with `ticket_access_read` first and revise the existing text (answer 1).
  It works through the subtask's own release; ownership is checked against
  the log (`project.task` with the subtask's id, any release).
- **Field values** (answers 2, 3): the project defaults through `default_get`
  and `onchange` like `requirement-transfer.ts` (rejected: copying project,
  customer and sale line from the parent; chosen by the user), then
  `parent_id`, `user_ids` empty, the first stage of the project by sequence,
  `priority` of the parent and `display_in_project` true. Odoo computes
  `display_in_project` from `parent_id` on create and drops the passed value,
  so it is written in a second call right after.
- **Deadline:** the parent's `date_deadline` if it lies in the future;
  empty or past gives today + 7 calendar days, end of the day in the user's
  time zone. The answer of the create tool says when the parent's deadline
  has passed, and the instructions tell Claude Code to point that out to the
  user.
- **Notifications:** Odoo's usual notifications for a new task (e.g. to
  project followers) are fine in projects; no context to suppress them.
  Helpdesk tickets get no subtasks, so the helpdesk concern does not apply.
- **Release of the subtask:** created in the same step as the log entry,
  active at once, with `parentId` set to the parent release; no browser
  notification, since nothing waits for the user. Creating a subtask needs
  an active release of the parent task.
- **Duplicates:** no technical check; Claude Code sees existing subtasks and
  their marker in the read output (answer 9).
- **Log link:** a log entry with `project.task` links the task in Odoo through
  the existing task URL template; no link to the subtask's release (answer 7).
- **Rules for subtasks** (`prompts/ticket-access/subtask.md`, German, agreed
  with the user): a subtask holds one bounded part, e.g. one bug from testing
  or an area like "Frontend" of a large ticket. Less is more; German, factual,
  short; facts only, assumptions marked; no repetition of the parent; never
  passwords, credentials, tokens or personal data; one subtask per bug or
  area. Title short (about 60 characters) and unique among the subtasks.
  Description (may be visible to the customer): for a bug steps to reproduce,
  expected and actual behavior, page, browser or device; for a split the
  scope and boundaries; links only to environments reachable without a
  development environment. Internal description: technical hints, empty if
  there is nothing internal. Format as for notes.

Decided when package 3 started:

- **One notification per request:** the sidebar polls the pending requests
  (id, number, candidate titles) instead of their count and remembers the ids
  it has seen; it notifies the ids that are new since the last poll. The
  first answer after loading only sets the base, as before.
- **Route:** `/api/ticket-access/pending-count` becomes
  `/api/ticket-access/pending` and answers the pending requests; the badge
  uses their number. It is only used by the sidebar, so the rename breaks
  nothing.
- **Several tabs:** every tab notifies on its own; the notification `tag`
  `ticket-access-<id>` makes the browser replace a duplicate instead of
  showing it twice. Rejected: a `BroadcastChannel` between the tabs, extra
  logic for a rare case.
- **Anchor later:** a link to the entry in the overview (`#<id>`) and any
  highlighting come with the planned rework of the overview.
- **Text:** "<number>: <title>" with one candidate; with several "<number>:
  <title> / <title> (<n> matching tickets)", in English like the rest of the
  interface.

Decided when package 2 started:

- **Create only:** package 2 offers adding a note; updating and deleting are
  left out for now. Deleting is rare and done by the user in Odoo (Odoo only
  empties the message there, which is enough).
- **Own notes after a new release:** notes stay in Odoo when a release is
  revoked. Once the ticket is released again, notes created through the
  interface count as own notes again (relevant for a later update tool). The
  check uses the log entries of all releases of the ticket.
- **Message ids in the read output:** every message shows its Odoo id; own
  notes are marked, e.g. "created through Co-Worker". Rejected: a separate
  list tool, an extra call for information the read already has.
- **Markdown to HTML:** `markdownToOdooHtml` (`marked`, already used by Ticket
  Forge) converts the note before `message_post`, the reverse of `turndown`. Rejected: plain text with line breaks, which loses
  lists, links and code formatting in Odoo.
- **No mentions:** the rules forbid `@` mentions; there is no partner
  notification.
- **Link to the note:** the detail page links `/mail/message/<id>` in Odoo,
  which opens the ticket at the note. To be verified for the Odoo version in
  use; fallback is the link to the ticket.
- **Rules for notes** (`prompts/ticket-access/comment.md`, German, agreed
  with the user): less is more, only what the task needs; German, factual,
  short, no greeting or signature; facts only, assumptions marked; no
  repetition of the ticket; never passwords, credentials, tokens or personal
  data; no mentions. Content where it fits: status (branch, commit, file),
  a short testing hint when something was implemented, links to live,
  staging or test environments only if they appear in the ticket or project
  (never guessed) and are reachable without a development environment (no
  DDEV or other local URLs such as `*.ddev.site` or `localhost`), findings with reasons, open points, contradictions
  between description, internal description and customer messages. Format:
  Markdown with short paragraphs, lists, `code` for files, commands and
  identifiers; headings only in longer notes, at most level 3; paths relative
  to the project root.
- **Subtasks** (answers 10, D, 1): only below project tasks, one level; Claude
  Code writes title, description and internal description; the other fields
  are copied from the parent task like the Ticket Forge transfer does. Files
  are added in a separate call. Changing and deleting only own subtasks.
- **Files** (answers 13, H): at most 5 MB per file, checked before Base64
  encoding; allowed: PNG, JPG, WebP, GIF, PDF, CSV, TXT, LOG, JSON; attached to
  the ticket or to a comment. Reading attachments also up to 5 MB: images as
  image content, text files as text, others as metadata only.
- **Rules** (answers 14–16, G): one prompt file per action, e.g.
  `prompts/ticket-access/comment.md` and `prompts/ticket-access/subtask.md`;
  a tool returns them so Claude Code writes the content itself, like
  `get_ticket_guidelines`.

## Checklist

### 1. Releases and reading

- [x] Rename the MCP server to `coworker` and the token to `COWORKER_MCP_TOKEN`; move the Ticket Forge tools into their own registration function
- [x] Prisma migration: `TicketAccess` and `TicketAccessLog`
- [x] Repository: request, grant (with candidate choice), revoke, list, find active by number, log call
- [x] Number resolution: strip prefix, look up helpdesk and task, store candidates
- [x] Area "Ticket Access" in `areas.ts` and the sidebar
- [x] List page: releases with number, title, type, status, dates, parent link
- [x] Grant and revoke actions, candidate choice for ambiguous numbers
- [x] Detail page with the log of the release
- [x] Route for the pending count; sidebar badge with polling and browser notification, permission button
- [x] HTML-to-Markdown conversion with `turndown`
- [x] Odoo reading: record, chatter without system messages, attachments, subtasks
- [x] MCP tools `ticket_access_request`, `list_ticket_access`, `ticket_access_read` with access check and logging; instructions section
- [x] Tests with curl: without release, pending, active, revoked, ambiguous number
- [x] Instructions: point out contradictions after reading a ticket
- [x] Guide: update `claude-code-mcp.md` (rename, Ticket Access), re-register in Claude Code and a real test
- [x] Lint and check all routes

### 2. Comments

- [x] Acceptance criteria agreed
- [x] Verify in Odoo: `message_post` with the note subtype through JSON-2, returned message id, link `/mail/message/<id>`
- [x] Prompt file `prompts/ticket-access/comment.md` with the agreed rules
- [x] Reuse `markdownToOdooHtml` from `odoo-html.ts` (`marked` is already installed for Ticket Forge)
- [x] Odoo writing: post an internal note on a helpdesk ticket or project task, return the message id
- [x] Repository: find the ids of notes created through the interface for a ticket (log entries of all its releases)
- [x] Read output: Odoo id per message, mark own notes
- [x] MCP tools `ticket_access_comment_rules` and `ticket_access_add_note` with access check, empty-text check and logging
- [x] Detail page: link from a log entry to the note in Odoo
- [x] Instructions section and guide `claude-code-mcp.md`: new tools
- [x] Tests with curl: without release, empty text, active release; check formatting and visibility in Odoo; read back
- [x] Lint and check all routes

### 3. Notifications

- [x] Acceptance criteria agreed
- [x] Repository: pending requests with id, number and candidate titles
- [x] Route `/api/ticket-access/pending` replaces `pending-count`
- [x] Hook: poll the pending requests, remember seen ids, one notification per new request with its own tag and text
- [x] Guide `claude-code-mcp.md`: one notification per request
- [x] Test in the browser: single, several and ambiguous requests, reload, click
- [x] Lint and check all routes

### 4. Subtasks

- [x] Acceptance criteria agreed
- [x] Prompt file `prompts/ticket-access/subtask.md` with the agreed rules
- [x] Extract the project defaults (`default_get`/`onchange`, sale line) from `requirement-transfer.ts` into a shared helper
- [x] Odoo writing: create a subtask (defaults, parent, stage, priority, deadline, `display_in_project`, HTML descriptions); return id and whether the parent deadline has passed
- [x] Odoo writing: update title, description and internal description of a task
- [x] Repository: create the subtask's release with parent release; find own subtask ids from the log
- [x] Read output: mark own subtasks
- [x] MCP tools `ticket_access_subtask_rules`, `ticket_access_create_subtask`, `ticket_access_update_subtask` with access, type, level, ownership and empty-title checks and logging
- [x] Detail page: link a `project.task` log entry to the task in Odoo
- [x] Instructions section (read before update, point out a passed deadline) and guide `claude-code-mcp.md`
- [x] Tests with curl on 7052: refusals, create, read back, update, release of the subtask, check fields in Odoo
- [x] Lint and check all routes

### 5. Files

- [x] Acceptance criteria agreed
- [x] Verify in Odoo on 7052: `ir.attachment` create plus `message_post` with `attachment_ids`; `curl` from the host to the DDEV URL (certificate)
- [x] Prisma migration: `TicketAccessUpload`; `tmp/ticket-access-uploads/` in `.gitignore`
- [x] File checks: size, extension, signature, XLSX entry, UTF-8 without NUL bytes
- [x] Upload repository: prepare, store, find for attaching, delete, cleanup of expired uploads
- [x] Route `POST /api/ticket-access/uploads/[id]` (one file, multipart)
- [x] MCP tool `ticket_access_prepare_upload` with the `curl` command
- [x] Odoo writing: attachments with a note; `ticket_access_add_note` with upload ids, one log entry per attachment
- [x] Odoo reading: one attachment by id; MCP tool `ticket_access_read_attachment` (image, text cut at 100 KB, metadata)
- [x] Detail page: link `ir.attachment` log entries to the download
- [x] Rule in `comment.md`; instructions section and guide `claude-code-mcp.md`
- [x] Tests with curl on 7052: refusals (size, type, content, expired, used, foreign ticket), note with files, read image, text and PDF
- [x] Lint and check all routes
