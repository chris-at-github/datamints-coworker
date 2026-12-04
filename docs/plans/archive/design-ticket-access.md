# Design Ticket Access (Redesign Phase 2)

## Context & Goal

Ticket Access (`/ticket-access` and `/ticket-access/[id]`) takes over the redesign of
`docs/design/prototypes/ticket-access.html` on top of the components from Phase 1. The gap analysis
(migration-notes §12) sorted every change into presentation, changed function or new data; the
user decided the open questions. Presentation and function changes go into separate commits. The
module CSS of the area is cleaned up per migration-notes §7.

## Non-Goals

- No "Revoke all N" bulk action for idle releases (left out for now).
- No UI for a request without a matching ticket: `ticket_access_request` already fails if Odoo has
  no ticket with the number.
- No Prisma schema change; the new log entries use the existing `TicketAccessLog` table.
- No changes to Ticket Forge, Timesheet, the Ticket Picker or the MCP tools.
- No merge to `main`.

## Acceptance Criteria

1. Overview and detail page match the prototype at 375 px and 1200 px.
2. The changed functions (checklist "Function") work as described.
3. Existing functions work as before: grant, reject, revoke, save / send / discard the draft,
   notifications, the counter in the navigation.
4. No module CSS overrides a component.
5. `ddev exec npm run lint` is green before every commit, `ddev exec npm run build` at the end.

## Open Decisions

Decided by the user:

| Question | Decision |
|---|---|
| Base of the branch | Phase 1 squash-merged to `main` first, branch from `main` |
| "Requested as", "Requested", "Granted" on the detail page | Dropped (meta list as in the prototype) |
| Hint "Written by Claude Code on … replaces this one" | Dropped |
| Explanations next to Reload (upload in Odoo, followers) | Dropped |
| Download of an attachment | Kept as a small icon link next to the file name |
| Link "Created by Claude Code below its parent release" on the detail page | Dropped; the overview nests the subtask in the parent's card |
| Request without matching ticket | Cannot happen (tool fails), no UI |
| State of the tabs | Client state as in the prototype (not in the URL) |
| "Revoke all N" | Left out; the idle releases are revoked one by one |
| "Stage in Odoo" | Read from Odoo on the server when the detail page renders; "–" if it fails or the release is not active |

Taken while planning:

- Relative and day-based times ("4 min ago", "Today, 18:13") are rendered on the server, like
  the dates today; the page renders again on every change event. Helpers go to `src/lib/date.ts`.
- The list rows stay server components; a client component only switches the tabs and gets the
  sections as props, so nothing with a relative time is hydrated.
- "Live" = last call within 5 minutes, "idle" = no activity for more than 24 hours (prototype).
- Toasts use `useToast()` from Phase 1.
- `FileListItem` gets an optional `download` link (small ghost icon link at the end), the kept
  download of an attachment; `DetailHeader` gets `children` below ticket and actions (choice
  cards, error).
- `Field.SetHint` and `Field.SetError` for hints and errors inside a `Field.Set`; Base UI's
  `Field.Hint` and `Field.Error` need a `Field` root around them.
- "Stage in Odoo" streams in through `Suspense` (fallback "…"), so the page does not wait for
  Odoo; it reads only `stage_id` of the ticket.
- The composer has one Reload in its toolbar already in the presentation step; the function step
  adds the note and the invalid state.

## Checklist

- [x] Plan
- [x] Presentation: area layout with `PageHeader` instead of `AreaHeader`, time helpers
- [x] Presentation: overview as sections with card lists (Needs you, Active with idle collapsible,
      Revoked and rejected), ticket cell with activity line and live dot, nested subtasks, notice,
      empty states, row actions as small buttons with tooltips, errors as `Alert`;
      remove `TicketAccessActions.module.css`; badge tooltip in `TicketBadge`
- [x] Presentation: detail page with `DetailHeader`, `MetaList`, composer in a panel
      (`Composer`, `FileList` with download icon link, `RecipientList`, `Segmented`,
      `EmailPreview`, `ActionBar`), log as `DataTable` in a collapsible, send and discard dialogs
      in the new dialog layout; remove `MessageDraftPanel.module.css`,
      `MessageAttachmentList.module.css`, `TicketAccess.module.css`, `AccessTicket.module.css`
      (the detail page used them until this step)
- [x] Function: tabs All / Needs you / Active / Revoked with counters; page title with the count
- [x] Function: ambiguous number with choice cards and one Grant button
- [x] Function: revoke with an inline confirmation ("Revoke?", resets after 3 s)
- [x] Function: toasts after the actions, flash of a granted row
- [x] Function: composer with one Reload, note "To send: …" / "Unsaved changes", invalid state of
      the message field
- [x] Function: log entries "Release granted" and "Release revoked"
- [x] Function: tag "Asked again, revoked earlier"
- [x] New data: "Stage in Odoo" in the meta list
- [x] Build, check points for 375 px and 1200 px, archive the plan

## Check Points (375 px and 1200 px, by hand against the prototype)

Overview `/ticket-access`:

- [ ] Page header without subtitle, notice for notifications only until they are on
- [ ] Tabs All / Needs you / Active / Revoked with counters; "Needs you" counter in primary when > 0;
      "Active" lists releases with a draft too, "Revoked" without the tight spacing
- [ ] Browser tab shows "(n) Ticket Access" while requests or drafts wait
- [ ] Cards: badge, title link, number to Odoo, project, activity line with live dot; subtasks
      small in the parent's card; revoked rows muted
- [ ] Ambiguous number: info line, choice cards below the row, Grant disabled with tooltip until a
      card is chosen
- [ ] Row actions: Grant small, Reject and Revoke as icon buttons with tooltips; "Revoke?" in
      danger after the first click, back after 3 s; focus stays on the button
- [ ] Toasts after grant, reject, revoke and enabling notifications; the granted row flashes in
      "Active" and scrolls into view
- [ ] Idle collapsible with the inline bar text; "Revoked and rejected" collapsible
- [ ] Empty states with their icons
- [ ] 375 px: cards stack, actions below the ticket, tabs wrap

Detail page `/ticket-access/[id]`:

- [ ] Back link, large ticket with `<h1>`, actions on the right (below on 375 px)
- [ ] Meta list: Status (dot), Stage in Odoo (streams in, "–" on failure), Revoked/Rejected date,
      Last communication with live dot
- [ ] Log collapsed with counter; table with app icons for "Release granted / revoked", "Message
      sent", "Stage changed"; links with external-link or download icon; stacked cards on 375 px
- [ ] Composer (needs an active release with a draft): message and preview side by side (stacked on
      375 px), invalid outline and errors with hint for a refused format, one Reload, recipients,
      attachments with checkbox, date and download icon, size warning, missing files, stage as
      segmented control
- [ ] Action bar: Send …, Save, note "To send: …" / "Unsaved changes", Discard on the right
- [ ] Send dialog: header with Close, preview, aside with Reload, recipients, attachments; stage
      below; error above the footer; full screen on 375 px
- [ ] Discard dialog small with danger button; toasts after save, send and discard
- [ ] Unknown id: back link and empty state
