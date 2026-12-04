# Design Foundation (Redesign Phase 0)

## Context & Goal

The redesign of Ticket Access, Ticket Forge and Timesheet was handed over in
`docs/design/` (read `README.md` first; `migration-notes.md` rules the
implementation). Phase 0 lays the foundation all later phases build on:
design tokens and themes, base styles, the CSS tooltip, utilities, the font
and the icon component. Values come 1:1 from `docs/design/source/_root.scss`
and the base part of `source/components.scss`; every conversion is checked
against `docs/design/reference/*.compiled.css` with a comparison script.

## Non-Goals

- Components, the app shell and the component page (Phase 1,
  `feature/design-components`), including the solutions for the 50 selectors
  across component borders.
- Rebuilding Ticket Access, Ticket Forge or Timesheet (Phases 2–4), including
  cleaning up module CSS that overrides components.
- Removing `typography.css` or the app-only tokens still used by modules.
- Playwright screenshots; Phase 0 is checked manually.
- Activating the dark mode by system setting (stays a comment).

## Acceptance Criteria

1. The comparison script reports no deviation for `root.compiled.css`, the
   base block and the tooltip block of `components.compiled.css` that is not
   listed under "Comparison exceptions" below.
2. `ddev exec npm run lint` is green before every commit.
3. `ddev exec npm run build` is green at the end of the phase.
4. Existing pages keep their spacing (colliding tokens were moved first).
5. `CLAUDE.md` contains the block from `migration-notes.md` §13.

## Open Decisions

Decided with the user before the start (migration-notes §11 plus inventory):

| # | Topic | Decision | Reason |
| --- | --- | --- | --- |
| 1 | Tooltip | CSS tooltip `[data-tooltip]` in `base.css` (layer `base`); the Base UI wrapper only where `overflow` would clip | Works in server components; `utilities` would override components that position the element themselves |
| 2 | Icons inside components | `svg` selector in the component module (`.tag svg`) | No extra props; the base rule lives in the Icon component |
| 3 | Typography | Keep `typography.css` for now, remove it in Phases 2–4 once unused | Avoids touching all areas in Phase 0 |
| 4 | Tokens with the same name and another value | Move usages first: `--spacing-20` → `--spacing-4` (4px), `--spacing-40` → `--spacing-12` (12px), `--color-neutral-50` → `--color-neutral-600` (56.2 % instead of 59 %, accepted); then set the design values. Font tokens take the design values | Existing pages stay as they are until their phase; font changes are part of the redesign |
| 5 | Collapsible, radio selection, checkbox | Native `<details>`, `<input type="radio">` and `<input type="checkbox">` (Phase 1) | Semantics and CSS 1:1 from the design, no `"use client"` needed |
| 6 | App shell | Module `src/modules/AppShell/`, replaces `Sidebar` (Phase 1) | Area-specific layout, `.page` stays a direct child of `body` |
| 7 | Visual check | Manual checklist in Phase 0; Playwright decided again before Phase 1 | Phase 0 changes few visible things |
| 8 | Prototype `<style>` vs `components.compiled.css` | Identical; prototype-only scaffolding (`.specimen*`, `.matrix*`, `.prototype*`, `.prototype-controls*`, `.accordion*`) is not taken over | Only used by the component pages of the prototypes |
| 9 | Font | DM Sans via `next/font/google`, 400 and 500 plus 400 italic, replaces Inter | Same mechanism as before; italic for `<em>` in Markdown and e-mail previews. Two `DM_Sans` calls (normal 400/500, italic 400): with `style: ["normal", "italic"]` the Turbopack dev server fails with "next/font/google queries have exactly one entry" (the build works) |
| 10 | Icon size and stroke | `var(--icon-size, 1.125em)` and `var(--icon-stroke-width, 1.5)` in `Icon.module.css`; `--icon-*` no longer global tokens | Card and Logo keep adjusting their icon via the component variable |
| 11 | Comparison script | `.tmp/design-compare/` (gitignored), run with `ddev exec node` | Node only runs in the container, which only mounts the project |
| 12 | `.visually-hidden` | Keep the app version with `clip-path: inset(50%)` | `clip` is deprecated (Stylelint) |
| 13 | Base vs. normalize | Base rules from the design in `base.css`, without what `normalize.css` already does | Nothing defined twice |
| 14 | `Button.Group` / `Button.Split` | Design `.button-group` is the app's `Button.Split`; the app's `Button.Group` is a list. Rename in Phase 1 | Naming conflict found in the inventory |

### Inventory

**Tokens with the same name and another value** (usages in `src/`):

| Token | App | Design |
| --- | --- | --- |
| `--spacing-20` | 4px (37×) | 16 → 20px fluid |
| `--spacing-40` | 12px (18×) | 32 → 40px fluid |
| `--spacing-80` | 48px (0×) | 56 → 80px fluid |
| `--color-neutral-50` | `oklch(59% 0 0deg)` (4×) | `oklch(98.5% 0.003 87deg)` |
| `--font-family-default` | Inter (next/font) | DM Sans |
| `--font-line-height` | 1.6 | 1.7 |
| `--font-size-default/small/large` | 16 / 14 / 18px | 16→17 / 14→15 / 18→20px fluid |
| `--font-weight-bold` | 700 | 600 |
| `--display-line-height` | 1.1 | 1.2 |

Equal: `--display-font-family`, `--display-font-weight`,
`--border-radius-small/default`. Not taken over (unused):
`--page-header-height`, `--page-header-offset`, `--container-width-default`.
App-only tokens that stay: `--color-base-*`, `--color-neutral-10…90` (without
50), `--color-ruler*`, `--color-outline`, `--color-background-active`,
`--spacing-10/30/50/60/70/90/100/110`, `--font-weight-default/medium`,
`--font-color-*`, `--display-font-size-1…3`, `--transition-duration-default`,
`--page-*`.

**Components** (`src/components/` → `components.md`): Button, `Button.Icon`,
`Button.Link`, `Button.IconLink` → `.button`; `Button.Split` →
`.button-group`; Field → `.field`, `.input`, `.textarea`; Checkbox (Base UI) →
native `.checkbox`; ToggleGroup → `.segmented`; Tabs → `.tabs`; Dialog,
AlertDialog → `.dialog`, `.dialog--small`; Menu, Popover → `.menu`,
`.popover`; Tooltip → `[data-tooltip]`; Logo → `.brand`; Icon → `.icon`; Card
and Ruler have no counterpart. Existing module counterparts: Sidebar (app
shell, navigation), AreaHeader (`.page-header`), TicketPicker (`.picker`,
`.option-list`), TicketBadge (`.ticket-badge`), TicketRowContent (`.ticket`),
StatusIcon (`.entry-status`), TicketField (`.ticket-select`),
TimesheetPagination (`.date-pager`).

**Module CSS overriding components** (for Phases 2–4, migration-notes §7):

- `Button.Icon` / `Button.IconLink` size and background: `FavoriteButton.module.css:2`,
  `TicketRowContent.module.css:22`, `TicketPicker.module.css:73`, `TicketField.module.css:66`
- `Dialog.Popup` / `AlertDialog.Popup` width: `MessageDraftPanel.module.css:76`,
  `RequirementOdooPanel.module.css:118,127`, `TicketField.module.css:77`
- `Field.Control` textarea height: `RequirementForm.module.css:22`, `TimesheetEntryDetail.module.css:41`
- `Button.Group` items: `TimesheetRow.module.css:29,41`; `Button` gap: `RequirementAiPanel.module.css:27`
- `Card`: `StartPage.module.css:23,32`; Icon color: `StatusIcon.module.css:1`
- Native controls styled like fields or buttons: `PickerList.module.css:16`,
  `TimesheetRow.module.css:45–90`, `TimesheetInternalNote.module.css:10`,
  `TicketField.module.css:8–61`, `RequirementOdooPanel.module.css:42`,
  `TimesheetPagination.module.css:8`, `TicketPicker.module.css:87`
- Native tables styled per module: `TicketAccess.module.css:13`,
  `RequirementList.module.css:36`, `TimesheetTable.module.css:9`, `TimesheetRow.module.css:4`

No inline styles and no `:global` in `src/modules/` and `src/app/`.

### Comparison exceptions

Deviations from the reference that are allowed (kept in sync with
`.tmp/design-compare/exceptions.json`):

Scope of Phase 0: all of `root.compiled.css`, the base block (lines 1–95) and
the tooltip block (lines 241–316) of `components.compiled.css`, plus the
reduced-motion rule for `.icon--spin`; 38 rules. The script ignores `@layer`
wrappers, attribute quotes, `currentColor` case and expands `inset` into
longhands (Stylelint rewrote `top/right/bottom/left` of
`[data-tooltip-position="left"]::after`). App-only custom properties (34) are
listed as info, not as deviations.

| Selector | Property | Reason |
| --- | --- | --- |
| `:root` | `--page-header-height`, `--page-header-offset`, `--container-width-default` | From another project, not used (migration-notes §3) |
| `*`, `body`, `h1`–`h4`, `p`, `fieldset` | `margin` | `* { margin: 0 }` in `normalize.css` covers it |
| `ul`, `ol`, `dl`, `dd` | whole rule | Only `margin: 0`, covered by `normalize.css` |
| `body` | `min-height`, `-moz-osx-font-smoothing` | Kept from `normalize.css` |
| `body` | `position: relative` | Base UI scroll lock in iOS Safari (`css.md`) |
| `h1`–`h4`, `p` | `text-wrap`, `overflow-wrap` | Kept from `normalize.css` |
| `.visually-hidden` | `clip` / `clip-path` | App version with `clip-path: inset(50%)`, `clip` is deprecated (decision 12) |
| `.icon` | `width`, `height`, `stroke-width` | Component variables with the design value as default (decision 10) |

Result: 38 rules, 33 findings, all excepted, none open.

Not yet usable from modules: `.icon--spin`, and the icon modifiers
`.icon--filled` and `.icon--attention`, which live outside the base block.
The Icon component gets props for them in Phase 1.

## Checklist

- [x] Branch `feature/design-foundation`, ignore `*:Zone.Identifier` and `.tmp/`
- [x] Commit `docs/design/`
- [x] Write this plan
- [x] Comparison script in `.tmp/design-compare/` (not committed)
- [x] Add the design palette and spacing scale without colliding names; move usages of `--spacing-20`, `--spacing-40`, `--color-neutral-50`
- [x] Take over the design tokens (colliding names, font, display, semantic spacings, container, error colors); `--icon-*` is dropped with the icon step, the Icon module still reads it
- [x] Add the three themes and `[data-theme]` background and color
- [x] Take over the base styles without duplicates from `normalize.css`
- [x] Add the CSS tooltip in `base.css`
- [x] Add `[hidden]` to `utilities.css`
- [x] Switch the font to DM Sans
- [x] Fix the dev server error with normal and italic in one font call (separate italic call)
- [x] Take over the icon style in the Icon component; drop the global `--icon-*` tokens
- [x] Run the comparison, fix Stylelint findings, complete the exception list
- [x] Add the UI block from migration-notes §13 to `CLAUDE.md`
- [x] Build (manual checklist handed over to the user)
