# Design Timesheet (Redesign Phase 4)

## Context & Goal

The Timesheet (`/timesheet`, `/timesheet/[pageId]`) takes over the redesign of
`docs/design/prototypes/timesheet.html` on top of the components from Phases 1–3: the date pager
(components.md §5.1) and the time sheet grid (§5.2) become modules of the area, the entry detail
becomes a dialog over the grid. The gap analysis (migration-notes §12) sorted every change into
presentation, changed function or new data; the user decided the open questions. Presentation and
function changes go into separate commits. The module CSS of the area is cleaned up per
migration-notes §7.

## Non-Goals

- No change to the review prompt, the Odoo transfer logic or the Ticket Picker (Phase 3).
- No change to Ticket Access or Ticket Forge.
- No merge to `main`.

## Acceptance Criteria

1. Timesheet page and entry detail match the prototype at 375 px and 1200 px.
2. The changed functions (checklist "Function") work as described.
3. Existing functions work as before: pages (new, new for a date, paging, archive, restore),
   entries (edit with save on leaving a field, time mask and rounding, ticket choice, internal
   booking text, add rows, delete), selection, review run with cancel, transfer, detail with
   review, transfer and unlink.
4. No module CSS overrides a component.
5. `ddev exec npm run lint` is green before every commit, `ddev exec npm run build` at the end.

## Open Decisions

Decided by the user:

| Question | Decision |
|---|---|
| Entry detail | Dialog without its own URL; the route `/timesheet/[pageId]/entries/[entryId]` is removed |
| Route `/timesheet/archive` | Removed; "Archived pages" opens a dialog |
| Menu "More" (⋯) | Kept; its "Archived pages" opens the dialog. The page menu gets the entry as well, as in the prototype |
| Undo after deleting a row | Soft delete with a `deletedAt` column (migration); entries deleted more than a day ago are removed for good when a page loads |
| Enter in the booking text | Stays a line break; only the time fields jump to the next row with Enter and ↑/↓ |
| Selection | Same logic as before: every row has a checkbox, "Select all" takes all shown rows |
| Definition of Done | As in Phase 3 |

Taken while planning:

- Date pager, time sheet grid and entry status are modules in `src/modules/Timesheet/` (no layer);
  the selectors across components from the Phase 1 plan (rows 45–50) are solved there: `svg` in
  the module, `TicketNumber` with the class of the grid, `Alert` with the class of the row, the
  confirming delete button gets `time-sheet__action--keep`.
- The confirmation before archiving a page keeps "Cancel" (as in Ticket Forge).
- The entry detail is presentation and function at once (dialog instead of page); it is one
  function commit.
- `TicketField`, `TicketSummary` and the old picker `TicketBadge` are replaced by `TicketSelect`
  and removed.

## Checklist

- [x] Plan
- [x] Presentation: page header with `PageHeader` and the date pager (weekday and date, "Today",
      page menu with icons), "New" split button with the popover "Page for a date", archive icon
      button, "More"; loading and error states, `Notice` on an archived page, not-found page;
      remove `AreaHeader` from the area and the CSS of header, pagination and "new for a date"
- [x] Presentation: time sheet grid (rows as cards, `TicketSelect` cell with Odoo link, entry
      status icons, row actions on hover, note popover with "Done", total row, "Add rows" in the
      footer, mobile cards), `MetaList`, `ActionBar`; remove the CSS of table, row, note, status
      icon and ticket field
- [x] Function: entry detail as dialog (layout of the prototype, previous/next, review in the
      label with the hint by duration, Odoo status with "Missing", unlink); remove the entry route,
      `TimesheetEntryDetail.module.css`, `TicketField`, `TicketSummary`, the picker `TicketBadge`
- [x] Function: tabs All / Not reviewed / Not in Odoo with empty states
- [x] Function: results of review and transfer as toasts, spinner in the running row, flash of
      changed rows; toasts in the detail
- [x] New data: `deletedAt` for entries (migration), cleanup after a day
- [x] Function: delete with inline "Delete?" and toast with "Undo"
- [x] New data: entry count and booked time per page (page menu, archived pages)
- [x] Function: archive and restore with toasts ("Undo"), toasts after "New", dialog "Archived
      pages"; remove `/timesheet/archive` and `TimesheetArchive.module.css`
- [x] Function: keyboard in the time fields (Enter, ↑/↓), click on a cell focuses its field,
      invalid times marked, "Try again" after a load error
- [x] Build, check points for 375 px and 1200 px, archive the plan

## Check Points

To check by hand in the browser (dev tools at 375 px and 1200 px width).

**1200 px**

- [ ] Header: arrows, weekday and date with chevron, "Today" tag; page menu with check or
      calendar icon and the booked time per page, "Archived pages" at the end.
- [ ] "New" split button: disabled with tooltip when today's page exists; the popover "Page for a
      date" creates a page or opens the existing one, each with a toast.
- [ ] Archive icon button: disabled on today's page; the confirmation keeps "Cancel"; after
      archiving a toast with "Undo" that opens the page again.
- [ ] Meta list: Booked, Time, Reviewed n of m, In Odoo n of m, tag "N failed" with the error icon.
- [ ] Tabs All / Not reviewed / Not in Odoo with counts; the empty states of the two filters;
      total row and "Add rows" only under "All".
- [ ] Grid: rows as white cards in the grey panel; cells become fields on hover and focus;
      selected rows with a 2 px outline; status icon with tooltip; actions show on hover, a filled
      note stays visible; the Odoo link sits at the top right of the ticket cell.
- [ ] Keyboard: Enter, ↓ and ↑ in Start and End jump to the same field of the next or previous
      row; Enter in the booking text adds a line break; a click on the free space of a cell
      focuses its field.
- [ ] Delete: an empty row goes at once; a filled row turns the button into "Delete?" for 3 s,
      then a toast "Row deleted" with "Undo" brings it back at its place.
- [ ] Review texts and Transfer to Odoo: spinner in the running row, progress in the action bar,
      flash of the changed rows, result as a toast; "Cancel review" while reviewing.
- [ ] Detail dialog (Maximize button): booking text focused; review button in the label with the
      hint by duration; Start/End/Time, ticket with Odoo link, Odoo status with "Missing";
      previous/next; transfer and unlink with toasts; a failed transfer as an alert.
- [ ] Dialog "Archived pages" (page menu and "More"): entries and booked time per page, "Show"
      and "Restore" with a toast; empty state without archived pages.
- [ ] Archived page: notice with "Restore", toast after restoring.
- [ ] Load error: alert with "Try again".

**375 px**

- [ ] Header wraps without overflow; date pager and actions stay usable.
- [ ] Rows as cards with four lines: times and status, ticket, text, actions; actions always
      visible.
- [ ] Total row under the times, label on its own line; action bar wraps.
- [ ] Detail dialog in one column; note popover and ticket picker fit the screen.
