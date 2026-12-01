# Customer Message Drafts

## Context & Goal

Ticket Access lets Claude Code read released Odoo tickets and write internal
notes, but nothing reaches the customer. Claude Code should now prepare a
message to the customer that the user checks, edits and sends in the
Co-Worker. Claude Code can never send it itself.

Odoo sends a customer message to recipients it derives from the ticket's
followers; these depend on the customer and often include addresses that do
not belong to the ticket (e.g. `rechnung@`). So before sending, the user must
see exactly who gets the message, can reload that list after changing the
followers in Odoo, and confirms it in a dialog with a preview.

The formatting stays simple, since the message goes out as an email:
paragraphs, line breaks, lists, bold and links.

## Non-Goals

- Attachments on drafts (may come later through the upload of Ticket Access).
- Drafts for subtasks; only helpdesk tickets and main project tasks.
- Choosing or changing recipients in the Co-Worker; the user changes the
  followers in Odoo.
- Sending by Claude Code; there is no MCP tool that sends.
- Drafts stored in Odoo itself (Odoo's composer keeps drafts in the browser
  only).
- Scheduled sending (Odoo's "send later" would send on its own if forgotten).
- Editing or deleting sent messages.

## Acceptance Criteria

1. With an active release of a helpdesk ticket or a main project task,
   `ticket_access_draft_message` (number, message as Markdown) stores a draft
   in the Co-Worker; nothing is created in Odoo. Subtasks and tickets without
   a release are refused and the refusal is logged.
2. A ticket has at most one draft. A draft not sent yet is overwritten, even
   after the user edited it in the interface; the answer tells Claude Code
   that a draft was replaced.
3. Paragraphs, line breaks, lists, bold and links are allowed. Headings,
   tables, code and images are refused with a clear message, both by the tool
   and when saving in the interface.
4. `ticket_access_read` shows the open draft, so Claude Code revises it
   instead of writing a new one.
5. Rules in `prompts/ticket-access/customer-message.md` (German) with their
   own tool: "Hallo …"; "du" or "Sie" and the closing (Christian / Chris /
   Christian Pschorr) follow the earlier communication in the ticket; nothing
   from the internal description or internal notes; no passwords; less is
   more.
6. In the overview, releases with an open draft have a mark; every new or
   overwritten draft triggers a browser notification (e.g. "Draft: 7052 CP
   Test") through the same polling every 3 seconds.
7. The detail page shows the draft in a Markdown text field with a preview of
   the email, with "Save" and "Discard"; discarding deletes the draft after a
   confirmation.
8. The detail page and the confirmation dialog show the recipients as Odoo
   determines them when sending (followers subscribed to "Discussions",
   without the sender), each with name, email address and whether they get an
   email or only an Odoo inbox notification. Nothing can be chosen; changes
   are made in Odoo. Both places have "Reload", which reads the recipients
   from Odoo again.
9. "Send" opens a dialog with the preview, the recipients, "Send" and
   "Cancel"; cancel only closes the dialog. Without recipients sending is not
   possible. In Odoo the message appears in the conversation, visible to the
   customer; the sender is the user of the API key.
10. Right before sending the Co-Worker reads the recipients again; if they
    differ from those in the dialog, it does not send and shows the new list
    for a new confirmation.
11. After sending the draft is gone; the log shows an entry "Message sent"
    that links the message in Odoo.
12. Saving, sending and discarding need an active release.
13. The server instructions and the guide `claude-code-mcp.md` describe the
    flow; lint passes.

## Open Decisions

Decided in the requirement analysis:

- **Recipients by Odoo only** (answers A–C): Odoo cannot be trusted to send
  to a chosen subset; the Co-Worker shows what Odoo will do and the user
  corrects the followers in Odoo. Rejected: checkboxes per follower (a
  checkbox does not stop Odoo from notifying a follower); `message_notify` to
  chosen partners (unclear whether the message shows in the conversation and
  the customer portal).
- **Check before sending** (criterion 10): the recipients are compared by
  partner id and notification type; a difference refuses the send with the
  new list instead of sending to someone the user did not see.
- **Storage:** a table `TicketAccessDraft` with the release, the Markdown text
  and the times (created, updated by Claude Code, updated by the user);
  unique per ticket, so a new draft overwrites. Sent and discarded drafts are
  deleted; the log keeps the trace.
- **Format check:** the Markdown is parsed with `marked` (already used for
  Odoo HTML); tokens other than paragraphs, line breaks, lists, bold, emphasis
  and links are refused. The same check runs in the tool and in the route
  that saves. Rejected: plain text without Markdown (the user wants lists and
  bold); stripping forbidden syntax silently (the user would not see what
  changed).
- **Preview:** the HTML from `markdownToOdooHtml`, i.e. what Odoo receives,
  rendered in the page; Odoo's signature and mail layout are not part of the
  preview.
- **Sending:** `message_post` with `message_type: "comment"` and
  `subtype_xmlid: "mail.mt_comment"`, no `partner_ids`, so exactly the
  followers get it; to be verified on 7052.
- **Notifications:** the polling of pending requests is extended by drafts
  (id and updated time), so an overwritten draft notifies again; the
  notification tag is per draft.
- **Release revoked:** saving, sending and discarding need an active release,
  reusing the existing check (answer 11: the simpler way).

Verified in Odoo (reading only):

- "Discussions" is `mail.mt_comment` (id 1 here); its name is translated
  ("Diskussionen"), so it is resolved by its XML id.
- Recipients are the followers whose subtypes include it, without the author
  (the API user). Partners with an internal user get an email or an inbox
  notification by the user's `notification_type`; portal users and partners
  without a user get an email. A partner without an email address is shown
  as such.
- 7052 has the API user as its only follower, so it has no recipients; the
  real send test needs another follower (decided with the user then).
- Helpdesk tickets have the customer as a follower (portal user) and a field
  `email_cc`. A post in the conversation does not mail `email_cc`, only
  followers and partners passed explicitly; this could not be proven without
  sending, so `email_cc` is not shown.

## Checklist

- [x] Acceptance criteria agreed
- [x] Verify in Odoo (reading only): followers and subtypes of 7052 and of a helpdesk ticket, how recipients and notification types are derived, extra recipients of helpdesk tickets
- [x] Prisma migration: `TicketAccessDraft`
- [x] Format check of the draft Markdown (allowed tokens) with clear messages
- [x] Draft repository: save (overwrite), find by release, delete; open drafts for the overview and the polling
- [x] Rules `prompts/ticket-access/customer-message.md` and tool `ticket_access_message_rules`
- [x] MCP tool `ticket_access_draft_message` (helpdesk and main tasks only, overwrite hint); draft in `ticket_access_read`
- [x] Odoo: read the recipients of a ticket; send a draft as customer message
- [x] Routes: save, discard, recipients, send (with the recipient check)
- [x] Detail page: draft with text field, preview, save, discard, recipients with reload
- [x] Send dialog: preview, recipients, reload, send, cancel; new list on a difference
- [x] Overview: mark for releases with an open draft; browser notification per new or overwritten draft
- [x] Log: "Message sent" links the message in Odoo
- [x] Server instructions and guide `claude-code-mcp.md`
- [x] Tests: refusals (no release, subtask, format), overwrite, recipients and reload, recipient check; one real send on 7052 only after showing that the user is its only recipient and the user agreed (no real send: 7052 has no recipient besides the user, who tests sending later in the interface; no subtask test, since 7052 has no released subtask)
- [x] Lint and check all routes
