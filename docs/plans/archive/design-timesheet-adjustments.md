# Design Timesheet: Adjustments

## Context & Goal

Follow-up to the timesheet redesign (`docs/plans/archive/design-timesheet.md`) on the same branch
`feature/design-timesheet`:

- The ticket choice in the grid cell fills the cell. With a ticket, the choice is as wide as
  possible and the Odoo link sits at the very right, always visible.
- The Ticket Picker opens with the last used view, reliably. Today the picker stays mounted with
  its row: every row reads the stored view once when the page loads and keeps its own view, the
  "#" shortcut works once per row and is stored as the view, and every row loads its favorites
  when the page loads.
- The placeholder "What did you do?" of the booking text goes away.

## Non-Goals

- No change to the ticket field in the entry dialog.
- No other change to the views or the data of the Ticket Picker.
- No merge to `main`.

## Acceptance Criteria

1. Without a ticket, the ticket choice in the grid fills the whole cell.
2. With a ticket, the choice takes all space but the Odoo link, which is always visible at the
   very right of the cell.
3. Every opening of the Ticket Picker (Timesheet and Ticket Forge) starts with the last view chosen
   in the navigation, read at that moment; the first start without a stored view is "Favorites".
   "#" switches to "Enter number" on every opening without storing it.
4. The picker loads its data only when it is opened.
5. The booking text has no placeholder.
6. `ddev exec npm run lint` is green before every commit, `ddev exec npm run build` at the end;
   check points for 375 px and 1200 px.

## Open Decisions

Decided by the user:

| Question | Decision |
|---|---|
| Where does the ticket choice get wider? | Only the grid cell |
| Odoo link in the cell | Always visible |
| Start view of the picker | The last used view, but working correctly |
| Scope of the picker fix | Everywhere (Timesheet and Ticket Forge) |

Taken while planning:

- The state of the pickers moves inside `Dialog.Popup`, which Base UI mounts only while the dialog
  is open: `PickerPopup` becomes the frame, the stateful content goes inside it. Alternative
  rejected: mounting the picker only while open in every caller, which repeats the fix and drops
  the close animation.
- Only a click in the navigation stores the view; "#" is a shortcut for this opening.

## Checklist

- [x] Plan
- [x] Fix: picker state inside the popup, stored view read on every opening, "#" not stored
- [x] Presentation: ticket choice fills the cell, Odoo link always visible at the right
- [x] Presentation: remove the placeholder of the booking text
- [x] Build, check points for 375 px and 1200 px, archive the plan

## Check Points

**1200 px**

- [ ] Row without ticket: "Ticket" button over the whole cell width, hover background over the
      whole cell.
- [ ] Row with ticket: button up to the link, link at the very right, also without hover.
- [ ] Picker: choose "Recently booked", close, open in another row: starts at "Recently booked".
      Press "#" right after opening: "Enter number"; next opening starts at the stored view again.
- [ ] Network tab: loading the page sends no favorites request; opening the picker sends one.
- [ ] Ticket Forge: the picker behaves the same.
- [ ] Booking text of an empty row without a placeholder.

**375 px**

- [ ] Ticket line of the card: button over the full width, link at the right.
