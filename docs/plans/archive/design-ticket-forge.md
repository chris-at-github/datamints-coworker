# Design Ticket Forge (Redesign Phase 3)

## Context & Goal

Ticket Forge (`/ticket-forge` and `/ticket-forge/[id]`) and the Ticket Picker take over the
redesign of `docs/design/prototypes/ticket-forge.html` on top of the components from Phase 1 and
the extensions from Phase 2. The gap analysis (migration-notes §12) sorted every change into
presentation, changed function or new data; the user decided the open questions. Presentation and
function changes go into separate commits. The module CSS of the area is cleaned up per
migration-notes §7.

## Non-Goals

- No change to Ticket Access, the MCP tools or the AI rules of Ticket Forge.
- The Timesheet pages keep their look (Phase 4); only the Ticket Picker dialog they open changes,
  and the field that opens it (`TicketField`) keeps its look.
- No merge to `main`.

## Acceptance Criteria

1. Overview and detail page match the prototype at 375 px and 1200 px; the Ticket Picker matches
   the picker of the prototype.
2. The changed functions (checklist "Function") work as described.
3. Existing functions work as before: create, prepare, refine, undo, edit with save on leaving a
   field, archive and restore, target choice, transfer with the conflict dialog, release for
   Claude Code, unlink; the Ticket Picker in Timesheet and Ticket Forge.
4. No module CSS overrides a component.
5. `ddev exec npm run lint` is green before every commit, `ddev exec npm run build` at the end.

## Open Decisions

Decided by the user:

| Question | Decision |
|---|---|
| Base of the branch | Phase 2 squash-merged to `main` first, branch from `main` |
| Route `/ticket-forge/new` | Removed; "New" opens a dialog |
| Route `/ticket-forge/archive` | Removed; archived requirements in a collapsible of the list |
| "Archive all N" for "Transferred earlier" | Taken over |
| "Undo" in the archive toast | Taken over |
| Ticket Picker in the new design | In this phase (also used by Timesheet) |
| Time of the last transfer | New column `transferredAt` (migration); existing transferred requirements start with `updatedAt` |
| Release checkbox | Code logic stays: only for tickets the transfer created; disabled with hint if already released |
| Link "Open team/project in Odoo" | Kept next to the team/project field |
| Cancel in the conflict and unlink dialogs | Kept |
| Release error after a successful transfer | `Alert` in the transfer panel |
| Placeholder of the instruction | Shortened to the first example |
| "Show original" | Closed until clicked, as today |

Taken while planning:

- The Ticket Picker layout and its option list become components (`src/components/Picker/`,
  `src/components/OptionList/`, components.md §4.18 lists them as components); the data logic
  stays in `src/modules/TicketPicker/`.
- Ticket Forge chooses team/project and ticket through `TicketSelect` fields that open the picker;
  Timesheet keeps `TicketField` until Phase 4.
- The state "Transfer failed" and the note next to "Transfer" came with the presentation steps;
  they only show existing data in a new place.
- Relative times ("4 min ago") render on the server like in Ticket Access; the list is a server
  component with client rows.
- "Open questions" are counted from the list items below `## Offene Fragen` in the description.
- The description preview uses its own `marked` instance (`description-preview.ts`): the transfer's
  converter writes Odoo's checklist classes without checkboxes and imports turndown, which does not
  belong in the browser bundle. Unsafe links show as text, HTML is escaped, images show their alt text.

## Checklist

- [x] Plan
- [x] Presentation: area layout with `PageHeader` and "New", overview as sections To do /
      Transferred with card rows (ticket cell, context line, activity, tags, archive icon button,
      error `Alert`), empty states; remove `RequirementList.module.css`
- [x] Presentation: detail page with `DetailHeader`, `MetaList`, panels "Feedback from Claude",
      "Ticket" and "Transfer to Odoo" (`Composer`, `ActionBar`, `Segmented` target, `TicketSelect`
      fields, linked ticket as card), conflict and unlink dialogs in the dialog layout, not-found
      page; note next to "Transfer"; remove `RequirementAiPanel.module.css`,
      `RequirementOdooPanel.module.css` (`RequirementForm.module.css` goes with the "New" dialog)
- [x] Presentation: Ticket Picker in the design (`Picker`, `OptionList`, picker navigation,
      `Segmented` for "Assigned to me / All open" and the number type, footer "Remove ticket");
      clean up the picker module CSS
- [x] Function: "New" as dialog; remove `/ticket-forge/new` and `RequirementForm.module.css`
- [x] New data: `transferredAt` (migration), shown in the list and the linked ticket; moved before
      the tabs, which need it for "the last 3 days"
- [x] Function: tabs All / To do / Transferred; "Transferred" only the last 3 days, older ones in
      "Transferred earlier" with "Archive all N"; archived ones in a collapsible with "Restore";
      remove `/ticket-forge/archive`
- [x] Function: toasts for archive (with "Undo") and restore
- [x] Function: "Prepare" in the row of a draft, tag "N open questions"
- [x] Function: description "Edit / Preview"
- [x] Function: toasts after prepare, refine, undo, transfer and unlink; release error as `Alert`
- [x] New data: the customer of the target project (already stored in `TicketGroup.customer`, no
      migration)
- [x] Build, check points for 375 px and 1200 px, archive the plan

## Check Points (375 px and 1200 px)

Lint and build are green; every page answers 200. These points need a check in the browser
(not done by Claude, no browser in the container):

Overview `/ticket-forge`
- 1200 px: page header with primary "New"; tabs All / To do (primary count) / Transferred; card rows
  with ticket cell, activity "Changed …" / "Transferred …", tags (state, Claude Code, open
  questions), "Prepare" on drafts, archive icon with tooltip.
- 375 px: tabs scroll or wrap without overflow; row actions stay next to or below the cell.
- "Transferred earlier" and "Archived" open and close; "Archive all N" archives and shows a toast
  with "Undo"; "Undo" brings them back; "Restore" in "Archived" shows "„…“ restored".
- "New" opens the dialog with the focus in "Raw text"; empty raw text shows "Paste the raw text
  first."; "Create" with "Prepare with AI right away" opens the detail page and starts the AI.

Detail page `/ticket-forge/<id>`
- Header, meta list, "Feedback from Claude", "Ticket", "Transfer to Odoo" as in the prototype; at
  375 px the composer columns stack.
- Description: "Edit / Preview" switches; the preview shows headings, lists and checklists.
- Toasts after prepare, refine, undo, transfer ("Transferred to HD 5233" with notes) and unlink; a
  failed release shows as an error `Alert` in the transfer panel.

Ticket Picker (Ticket Forge "Existing ticket", Timesheet ticket field)
- 1200 px: navigation left (Personal / Search / Direct), content right, only the content scrolls;
  favorites count on the navigation item; footer "Remove ticket" only with a ticket.
- 375 px: navigation as a horizontal bar above the list; dialog full screen.
- Focus starts in the search; Enter picks the first option; ↓/↑ move through the options and back
  to the search; "#" as the first key switches to "Enter number".
- Star and pin toggle with a filled icon; "Open in Odoo" opens a new tab.
- Group mode ("New ticket" target): only "Create in" Helpdesk team / Project; choosing closes.
