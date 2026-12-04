# Design Components (Redesign Phase 1)

## Context & Goal

Phase 0 (`docs/plans/archive/design-foundation.md`) laid tokens, themes, base
styles, the tooltip, the font and the icon style. Phase 1 builds the
components of `docs/design/components.md` as CSS modules in
`src/components/`, the app shell and the component page. Rules and values
come 1:1 from `docs/design/source/components.scss` and are checked against
`docs/design/reference/components.compiled.css` with the comparison script
in `.tmp/design-compare/`.

## Non-Goals

- Rebuilding the pages of Ticket Access, Ticket Forge and Timesheet and
  cleaning up their module CSS (Phases 2–4).
- Any change to what the areas do; only markup and looks of shared
  components change.
- The modules Ticket Picker (Phase 2), date pager and time sheet grid
  (Phase 4); only their selector solutions are decided here.
- Inline confirmation ("Revoke?") and toasts with "Undo" in the areas
  (functional changes of Phases 2–4); the components only provide the looks.
- Playwright screenshots.
- Card, Ruler and the start page.

## Acceptance Criteria

1. Every row of `selector-analysis.md` §1 and §2 has a documented solution
   (tables below).
2. The comparison script reports no open finding for all component blocks
   (all blocks except `picker`, `option`, `option-list`, `date-pager`,
   `time-sheet`, `entry-status`); deviations are listed with a reason.
3. `ddev exec npm run lint` is green before every commit,
   `ddev exec npm run build` at the end.
4. The component page `src/app/prototype/components/` shows each component
   with the same matrix as the component pages of the prototypes.
5. The app shell replaces the sidebar: sidebar in theme `muted`, navigation
   groups, icon bar below 60rem, pending count of Ticket Access.
6. Existing calls of the components still compile and work; the areas may
   look mixed until their phase.

## Open Decisions

| Topic | Decision | Reason |
| --- | --- | --- |
| Existing components | Changed in place, API compatible; new parts and props are added | Areas keep working without a duplicate component set |
| Checkbox | Native `<input type="checkbox">` in place, same props (`checked`, `defaultChecked`, `indeterminate` via ref, `onCheckedChange(boolean)`, `disabled`, `name`) | Design uses the native checkbox with `accent-color`; all call sites use only these props |
| Segmented | New component with native radios; ToggleGroup stays until Phases 2–4 | Different API (radio group vs. toggle list) |
| Collapsible, Choice | Native `<details>` and radio inputs | Decided in Phase 0 |
| Fields | `.input`/`.textarea` via Base UI Field, `.select` native | Base UI Select renders its own listbox |
| Toast | Base UI Toast | Live region, timeout and pause are built in |
| Buttons | `variant="neutral"` → `"ghost"`, plus `primary`, `danger`, `size="small"`; `Button.Split` uses `.button-group`; the list `Button.Group` → `Button.List` | Names of the design |
| Dialog | Look plus moving by the header (desktop) as a separate commit; AlertDialog uses `.dialog--small` | Behavior of the component, not of an area |
| App shell | Module `src/modules/AppShell/` replaces Sidebar inside `.page`; area layouts use `<div className="page__main">` instead of `<main>` | One `<main>` per page |
| Visual check | Manual, checklist at the end | No Playwright |
| Card, Ruler | Unchanged; Ruler removed when unused | Not part of the design |

### Selectors across components (selector-analysis §1)

| # | Selector | Solution | Phase |
|---|---|---|---|
| 1 | `.brand__logo .icon` | `svg` in AppShell module (`.brand__logo svg`) | 1 |
| 2 | `.notice__text .icon` | `svg` in Notice | 1 |
| 3–4 | `.alert .icon`, `.alert--warning .icon` | `svg` in Alert | 1 |
| 5 | `.tag .icon` | `svg` in Tag | 1 |
| 6 | `.ticket-badge .icon` | `svg` in TicketBadge | 1 |
| 7–8 | `.list-row .choice .ticket`, `.choice .ticket` | Prop `<Ticket size="small">` | 1 |
| 9 | `.ticket__line > .ticket-badge` | className from the Ticket module to TicketBadge (Ticket renders the badge) | 1 |
| 10 | `.ticket__number .icon` | `svg` in Ticket | 1 |
| 11 | `.ticket__meta-item .ticket-badge` | className from the Ticket module | 1 |
| 12 | `.list-row .ticket` | Prop `<Ticket size="default">` (without a prop it inherits) | 1 |
| 13 | `.list-row__main > .ticket` | `.list-row__main > :last-child` in ListRow (changed from `> *`: in child rows the corner icon comes first, the ticket last) * | 1 |
| 14 | `.list-row--child .ticket` | Prop `size="small"` | 1 |
| 15 | `.list-row--muted .ticket__title` | Prop `<Ticket muted>` | 1 |
| 16 | `.ticket__activity .live` | Custom properties `--live-size` and `--live-gap`, set in `.ticket__activity`, read by Live | 1 |
| 17 | `.field__label .button` | className from the Field module (`Field` exports the class for buttons in the label) | 1 |
| 18 | `.file__name .icon` | `svg` in FileList | 1 |
| 19, 23 | `.collapsible .data-table tbody tr:nth-child(odd) (td)` incl. mobile | Custom property `--data-table-stripe`, set by Collapsible, read by DataTable | 1 |
| 20–21 | `.data-table a .icon`, `.data-table__app .icon` | `svg` in DataTable | 1 |
| 22 | `.toast .icon` | `svg` in Toast | 1 |
| 24–27 | `.button-group > .button…` | `> :not(:last-child)` / `> :not(:first-child)` in Button (the Base UI trigger renders the button directly, no wrapper) * | 1 |
| 28 | `.ticket-select-field > .button` | className from the TicketSelect module to its own IconLink | 1 |
| 29–32, 36, 39–43 | `.picker .navigation__*` incl. mobile, `.picker__navigation .navigation(__group)` | Prop `<Navigation variant="picker">`, rules in the Navigation module | 1 (CSS), use 2 |
| 33 | `.picker__toolbar .input` | className from the Picker module to Input | 2 |
| 34 | `.option__button .ticket` | Prop `size="small"` | 2 |
| 35 | `.field__label .tag` | className from the Field module (like 17) | 1 |
| 37, 44 | `.list-section__panel > .action-bar` incl. mobile | Prop `<ActionBar placement="panel">` | 1 |
| 38 | `.email-preview__body .checklist` | Element selector in EmailPreview (`ul:has(> li > input[type="checkbox"])`), no `:global` * | 1 |
| 45 | `.date-pager__current .icon` | `svg` in DatePager | 4 |
| 46 | `.time-sheet__cell--ticket .ticket__number` | Ticket exports `TicketNumber` with className, TimeSheet passes its class | 4 |
| 47, 50 | `.time-sheet__row > .alert` incl. mobile | className from TimeSheet to Alert | 4 |
| 48 | `.time-sheet__action.button--danger` | TimeSheet sets `time-sheet__action--keep` in the confirm state (same effect) | 4 |
| 49 | `.entry-status .icon` | `svg` in EntryStatus | 4 |


Rows marked * are checked with the comparison script. Numbering = row order
in selector-analysis §1.

### Selectors on native states (selector-analysis §2)

| Selector | Implementation |
|---|---|
| `[hidden]` | done in Phase 0 (`utilities.css`) |
| `.navigation__count[hidden]` | native, stays |
| `.button:disabled`, `:disabled:hover`, `--primary:disabled(:hover)`, `--ghost:disabled` | Base UI Button: `[data-disabled]` (base-ui.md); links have no disabled state |
| `.tabs__item[aria-selected=true]` (+ `::after`) | Base UI Tabs: `[data-active]` |
| `.collapsible__summary::-webkit-details-marker`, `.collapsible[open] .collapsible__chevron` | native `<details>`, stays |
| `.choice:has(.choice__input:checked)` | native radio, stays |
| `.input:disabled`, `.textarea:disabled` | Base UI Field.Control: `[data-disabled]` |
| `.select:disabled` | native select, stays |
| `.segmented__input:checked + .segmented__label` (2 rows) | native radio, stays |
| `.dialog::backdrop` | Base UI Dialog.Backdrop (`.dialog__backdrop`) |
| `.dialog[open]` | rules on Dialog.Popup (mounted only while open) |
| `.menu__item:disabled` | Base UI Menu.Item: `[data-disabled]`; hover/focus also `[data-highlighted]` |
| `.menu__item[aria-current=true]` | own attribute, stays |
| `.picker .navigation__item[aria-current=true]` | own buttons with `aria-current`, stays (Phase 2) |
| `.date-pager__current[aria-expanded=true]` | Base UI Menu.Trigger: `[data-popup-open]` (Phase 4) |


Menu and Popover: the absolute positioning of the design is replaced by the
Base UI Positioner (`sideOffset={4}`, `.menu--start` = `align="start"`).
Popups carry their theme themselves (Menu and Popover `muted`, Dialog
`default`, Toast `dark`).

### Implementation notes

Decisions taken while implementing, beyond the tables:

- **Dialog popup:** Base UI renders a `<div>` in a portal, so `.dialog` reproduces the browser
  styles of a modal `<dialog>` (fixed, inset 0, margin auto, height fit-content). No z-index: the
  portal sits at the end of `<body>`. The open/close fade of the old dialogs is gone (the design
  has none).
- **Dialog and AlertDialog parts:** `Close` without children is the close button at the top
  right; with children it stays a closing Button, so existing calls keep working. Existing
  dialogs in the areas have no `Header`/`Footer` yet and show without padding until their phase.
- **Dialog moving:** `Dialog.Header` is a client component; the offset lives in `--dialog-x` /
  `--dialog-y` on the popup (desktop only) and resets because Base UI unmounts the popup on close.
- **Fields:** `Field.Control` renders `.input`, the new `Field.Textarea` renders `.textarea`; the
  eight calls with `render={<textarea />}` were switched to `Field.Textarea` (markup unchanged).
  `Field.Select` is a native `<select>` rendered through `Field.Control`, so `Field.Label` names it.
  The two design rules for `:focus-visible` are merged at the position of the second one.
- **Checkbox:** native in place; `indeterminate` is set through a ref.
- **Menu and Popover:** right-aligned to the trigger by default (`align="end"`, like the design's
  `right: 0`). The menu keeps the app's scrolling for long lists (`max-height` from Base UI).
  `Popover.Title` keeps its previous styles; the design has no popover title.
- **Toast:** `ToastProvider` wraps the app in the root layout; `useToast()` shows a toast
  (4 s, 7 s with an action).
- **App shell:** the shell element carries both `.page` (stacking context for portals) and `.app`
  instead of sitting inside `.page`; the module's grid wins as unlayered CSS. Area layouts, the
  start page and the prototype layout render `<div>` instead of `<main>`.
- **Data table:** the mobile rules for `td[data-label="Details"]` and
  `td[data-label="Created in Odoo"]` are taken over 1:1. They depend on column names; a modifier
  class (e.g. `data-table__full`) would be independent of the text (proposal, not done).
- **Icon:** the reduced-motion block of the icon contained duplicated rules from the icon commit;
  fixed in its own commit.

### Comparison exceptions

Exceptions in `.tmp/design-compare/exceptions.json` added in this phase (Phase 0 entries are
listed in the archived plan `design-foundation.md`). Result at the end: 399 reference rules in
scope, 71 findings, all excepted.

| Reference rule | Properties | App | Reason |
|---|---|---|---|
| `.button:disabled` | all | `.button[data-disabled]` | Base UI Button sets data-disabled (base-ui.md) |
| `.button:disabled:hover` | all | `.button[data-disabled]:hover` | Base UI Button sets data-disabled (base-ui.md) |
| `.button--primary:disabled` | all | `.button--primary[data-disabled]` | Base UI Button sets data-disabled (base-ui.md) |
| `.button--primary:disabled:hover` | all | `.button--primary[data-disabled]:hover` | Base UI Button sets data-disabled (base-ui.md) |
| `.button--ghost:disabled` | all | `.button--ghost[data-disabled]` | Base UI Button sets data-disabled (base-ui.md) |
| `.tag .icon` | all | `.tag svg` | Icons in components via svg selector (decision §4) |
| `.ticket-badge .icon` | all | `.ticket-badge svg` | Icons in components via svg selector (decision §4) |
| `.live` | width, height | — | var(--live-size, 0.5rem): set by the ticket activity line (row 16) |
| `.live` | margin-right | — | var(--live-gap, 0): set by the ticket activity line (row 16) |
| `.ticket__line > .ticket-badge` | all | `.ticket__line > .ticket__badge` | className from the Ticket module (row 9) |
| `.ticket__meta-item .ticket-badge` | all | `.ticket__meta-item .ticket__badge` | className from the Ticket module (row 11) |
| `.ticket__number .icon` | all | `.ticket__number svg` | svg selector (row 10) |
| `.ticket__activity .live` | all | — | Custom properties --live-size and --live-gap on .ticket__activity (row 16) |
| `.navigation__label` (width <= 60rem) | clip, clip-path | — | clip-path: inset(50%) instead of the deprecated clip, like .visually-hidden |
| `.tabs__item[aria-selected=true]` | all | `.tabs__item[data-active]` | Base UI Tabs sets data-active |
| `.tabs__item[aria-selected=true]::after` | all | `.tabs__item[data-active]::after` | Base UI Tabs sets data-active |
| `.list-row .ticket` | all | `.ticket--default` | Prop `<Ticket size="default">` (row 12) |
| `.list-row--child .ticket` | all | `.ticket--small` | Prop `<Ticket size="small">` (row 14) |
| `.list-row--muted .ticket__title` | all | `.ticket--muted .ticket__title` | Prop `<Ticket isMuted>` (row 15) |
| `.list-row__main > .ticket` | all | `.list-row__main > :last-child` | Last child of the main part is the ticket; the corner icon of a child row comes first (row 13) |
| `.choice .ticket` | all | `.ticket--small` | Prop `<Ticket size="small">` (rows 7–8) |
| `.list-row .choice .ticket` | all | `.ticket--small` | Prop `<Ticket size="small">` (rows 7–8) |
| `.notice__text .icon` | all | `.notice__text svg` | Icons in components via svg selector (decision §4) |
| `.alert .icon` | all | `.alert svg` | Icons in components via svg selector (decision §4) |
| `.alert--warning .icon` | all | `.alert--warning svg` | Icons in components via svg selector (decision §4) |
| `.input:disabled` | all | `.input[data-disabled]` | Base UI Field.Control marks disabled with data-disabled (§5) |
| `.textarea:disabled` | all | `.textarea[data-disabled]` | Base UI Field.Control marks disabled with data-disabled (§5) |
| `.field__label .button` | all | `.field__label .field__button` | className from the Field module (decision §4, row 17) |
| `.field__label .tag` | all | `.field__label .field__tag` | className from the Field module (decision §4, row 35) |
| `.file__name .icon` | all | `.file__name svg` | Icons in components via svg selector (decision §4) |
| `.email-preview__body .checklist` | all | `.email-preview__body ul:has(> li > input[type=checkbox])` | Element selector for the converter output (decision §4, row 38) |
| `.list-section__panel > .action-bar` | all | `.action-bar--panel` | Prop placement="panel" (decision §4, rows 37, 44) |
| `.list-section__panel > .action-bar` (width <= 60rem) | all | `.action-bar--panel` | Prop placement="panel" (decision §4, rows 37, 44) |
| `.data-table tbody tr:nth-child(odd) td` | background | — | Stripe via --data-table-stripe, set by Collapsible (decision §4, row 19) |
| `.data-table tbody tr:nth-child(odd)` (width <= 60rem) | background | — | Stripe via --data-table-stripe, set by Collapsible (decision §4, row 23) |
| `.collapsible .data-table tbody tr:nth-child(odd) td` | all | — | Replaced by --data-table-stripe in Collapsible (decision §4, row 19) |
| `.collapsible .data-table tbody tr:nth-child(odd)` (width <= 60rem) | all | — | Replaced by --data-table-stripe in Collapsible (decision §4, row 23) |
| `.data-table a .icon` | all | `.data-table a svg` | Icons in components via svg selector (decision §4) |
| `.data-table__app .icon` | all | `.data-table__app svg` | Icons in components via svg selector (decision §4) |
| `.dialog` | position, top, right, bottom, left, display, flex-direction, height, margin, overflow | — | Base UI popup is a `<div>`: browser styles of a modal `<dialog>` reproduced, .dialog[open] rules merged (§5) |
| `.dialog[open]` | all | — | Popup is mounted only while open; display and flex-direction are on .dialog (§5) |
| `.dialog::backdrop` | all | `.dialog__backdrop` | Base UI Dialog.Backdrop (§5) |
| `.dialog::backdrop` | position, top, right, bottom, left | — | Browser styles of ::backdrop reproduced on the Base UI backdrop (§5) |
| `.toast .icon` | all | `.toast svg` | Icons in components via svg selector (decision §4) |
| `.menu` | position, top, right, z-index | — | Base UI Positioner places the popup (sideOffset 4, align); z-index on the positioner (§5) |
| `.popover` | position, top, right, z-index | — | Base UI Positioner places the popup (sideOffset 4, align); z-index on the positioner (§5) |
| `.menu` | max-height, overflow-y | — | Long lists scroll within the space Base UI reports (kept from the app) |
| `.menu--start` | all | — | Prop align="start" on Menu.Popup (§5) |
| `.menu__item:hover` | all | `.menu__item[data-highlighted]` | Base UI Menu.Item marks hover and keyboard focus with data-highlighted (§5) |
| `.menu__item:focus-visible` | all | `.menu__item[data-highlighted]` | Base UI Menu.Item marks hover and keyboard focus with data-highlighted (§5) |
| `.menu__item:disabled` | all | `.menu__item[data-disabled]` | Base UI Menu.Item marks disabled with data-disabled (§5) |
| `.popover--fixed` | all | — | Base UI Positioner places the popup (§5) |
| `.ticket-select-field > .button` | all | `.ticket-select-field > .ticket-select-field__link` | className from the TicketSelect module to its own IconLink (decision §4, row 28) |
| `.brand__logo .icon` | all | `.brand__logo svg` | Icons via svg selector in the AppShell module (decision §4, row 1) |

## Checklist

- [x] Branch `feature/design-components`
- [x] Comparison script: nesting, scope by BEM block
- [x] Write this plan
- [x] Rename button variant `neutral` → `ghost` and `Button.Group` → `Button.List`
- [x] Icon props `spin`, `filled`, `attention`
- [x] Button (variants, sizes, icon, link, split)
- [x] Indicator
- [x] Tag, Status, TicketBadge
- [x] Live
- [x] Ticket cell
- [x] Navigation
- [x] Tabs and Toolbar
- [x] ListSection, CardList, ListRow, InlineBar
- [x] Collapsible
- [x] Choice
- [x] Segmented
- [x] EmptyState, Loading
- [x] PageHeader, Notice, Alert, BackLink
- [x] DetailHeader, MetaList, Section, Panel
- [x] Field family, Input, Textarea, Select
- [x] Checkbox (native) and CheckboxField
- [x] FileList, RecipientList, EmailPreview
- [x] Composer, ActionBar
- [x] DataTable
- [x] Dialog look and AlertDialog
- [x] Move dialogs by their header
- [x] Toast
- [x] Menu
- [x] Popover
- [x] TicketSelect
- [x] App shell
- [x] Component page
- [x] Build and checklist for 375/1200 px

## Manual Check (375 px and 1200 px)

`ddev exec npm run build` passed; `/`, `/timesheet`, `/ticket-access`, `/ticket-forge`,
`/prototype` and `/prototype/components` return 200. Check by hand on
`/prototype/components` against the component page of the prototype
(`docs/design/prototypes/ticket-access.html`, route `#/components`), at 1200 px and at 375 px:

- [ ] App shell: sidebar muted with brand, groups "Time" and "Tickets", active entry white;
      375 px: icon bar on the left, tooltips to the right, counter as badge on the icon.
- [ ] Button matrix: variants, icon only square, small, disabled, loading spinner; split group.
- [ ] Tooltips: delay, positions top / bottom / right, `align="end"`.
- [ ] Ticket cells: badge column, title hover orange, number | project, live dot, muted entry.
- [ ] Choice cards and segmented control: primary frame on the selected option, focus outline.
- [ ] Fields on muted and on white: field surface, focus outline primary, invalid outline and
      error text, disabled, select arrow, small select, field header with tools, field row,
      ticket select (field and cell).
- [ ] Meta list: one row at 1200 px, two columns at 375 px.
- [ ] Tabs: full width, active tab underlined; release list with child row corner and action bar
      in the panel (375 px: action bar without negative margin).
- [ ] Collapsible: chevron turns, data table inside with white stripes.
- [ ] Alerts, notice, loading, empty state, file list (missing file crossed out, date hidden at
      375 px), recipients, email preview (checklist without bullets).
- [ ] Detail page: back link, large ticket, composer columns (one at 375 px), sticky action bar.
- [ ] Dialog: centered, only the body scrolls, close top right with tooltip left; desktop: moved
      by the header, centered again after reopening; 375 px: full screen, small dialog at the bottom.
- [ ] Menu and popover: muted, right- or left-aligned at the trigger, highlighted entry white,
      disabled entry grey.
- [ ] Toasts: bottom center, dark, 4 s, with "Undo" 7 s.
- [ ] Data table: zebra rows; 375 px: cards with "Details" over the full width.
- [ ] Keyboard: focus visible everywhere; Esc closes dialog, menu and popover; focus returns to
      the trigger; arrow keys move through radios, tabs and menu entries.

