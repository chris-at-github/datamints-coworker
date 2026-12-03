# Customer Message Attachments

## Context & Goal

The user uploads files to the Odoo ticket first (by hand or through
`ticket_access_add_note`) and later answers the customer. Customer message
drafts in the Co-Worker can only carry text so far. A draft should now carry
attachments chosen from the files already in the ticket: Claude Code proposes
them with the draft and writes the text to match, the user changes the choice
in the Co-Worker, and the files go out with the message.

## Non-Goals

- Uploading new files in the Co-Worker; files are in Odoo already.
- Copies of attachments; the existing attachments are linked to the message.
- Naming the attachments in the log entry "Message sent".
- Restricting the choice to files that are not in internal notes; every
  attachment of the ticket can be chosen, without a warning.
- Adjusting the text automatically when the user removes an attachment; the
  user edits the text.
- Moving files from internal notes to the ticket only (decided: notes keep
  explaining why a file exists).

## Acceptance Criteria

1. `ticket_access_draft_message` optionally takes ids of attachments of the
   ticket (from `ticket_access_read`); unknown ids are refused with a clear
   message.
2. When Claude Code overwrites the draft, its choice replaces the previous
   one.
3. `ticket_access_read` shows the chosen attachments of the open draft.
4. The detail page lists all attachments of the ticket with a checkbox, the
   name linked to the file in Odoo and the size; files with the same name can
   be told apart (e.g. by date or id). The choice is stored with "Save".
5. If the chosen attachments together exceed 3 MB, a warning is shown;
   sending stays possible.
6. The send dialog shows the chosen attachments; "Reload" reads recipients
   and attachments from Odoo again.
7. Right before sending the Co-Worker checks that all chosen attachments are
   still on the ticket; if one is missing, nothing is sent and the new state
   is shown for a new confirmation, as with the recipients.
8. In Odoo the chosen attachments belong to the customer message and reach
   the customer with the email; no copies are created, the existing
   attachments are linked. Checked beforehand in Odoo (reading only).
9. The rules say: with chosen attachments Claude Code writes the text to
   match ("anbei …"); without attachments it does not write "anbei"; it does
   not describe what is self-explanatory.
10. The server instructions and the guide `claude-code-mcp.md` describe the
    flow; lint passes.

## Open Decisions

Decided in the requirement analysis:

- **Choice by Claude Code and the user** (answer 2a): Claude Code proposes
  with the draft, the user changes it in the interface.
- **All attachments of the ticket** (answer 4a), no warning for files of
  internal notes; attaching a file to a customer message makes it visible to
  the customer on purpose.
- **Size warning only** (answer 7): 3 MB for the sum of the chosen files.
- **Files stay on internal notes**: a file belongs to the ticket either way;
  the note explains it. Rejected: attaching files to the ticket only (loses
  the context and changes nothing for the choice).

Decided during the implementation:

- **Storage:** a column `attachmentIds` with a JSON list on
  `TicketAccessDraft`; it is only read and written whole. Rejected: an own
  table (joins for a list that never changes in parts).
- **Linking:** `message_post` with `attachment_ids` of existing attachments.
  For internal users Odoo links them to the message as they are and only
  moves attachments of `mail.compose.message`; ticket attachments stay on the
  ticket. Deleting a message only deletes attachments of the model
  `mail.message`, so a file shared by a note and a message survives. In 5212
  the user sent through Odoo's composer, which created a copy (52954 on the
  note, 52955 on the message); the Co-Worker links instead.
- **Ids are checked against Odoo** in the tool, when saving and right before
  sending; the interface lists chosen files gone from Odoo so they can be
  removed and blocks sending until then.
- **One reload for both:** "Reload" next to the attachments and the
  recipients reads both from Odoo again.

## Checklist

- [x] Acceptance criteria agreed
- [x] Verify in Odoo (reading only): `message_post` with existing ticket attachments, deleting messages with shared attachments, links to open an attachment
- [x] Prisma migration: chosen attachments of a draft
- [x] Draft repository: write, edit and read the choice; check ids against the ticket
- [x] MCP tool `ticket_access_draft_message` with attachment ids; choice in `ticket_access_read`
- [x] Rules: text to match the chosen attachments
- [x] Odoo: read the attachments for the choice; send with attachments
- [x] Routes: save the choice, attachments in reload, check before sending
- [x] Detail page: list with checkbox, linked name, size; size warning
- [x] Send dialog: chosen attachments, reload, new state on a difference
- [x] Server instructions and guide `claude-code-mcp.md`
- [x] Tests: refusal of unknown ids, overwrite, check before sending; one real send only after asking the user (tested on 7052 with `anhang-test.txt`, id 52965; the real send was done and confirmed by the user in the interface)
- [x] Lint and check all routes
