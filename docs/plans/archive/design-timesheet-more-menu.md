# Design Timesheet: Archive in "More"

## Context & Goal

The menu "More" of the timesheet header no longer lists "Archived pages" (they stay in the page
menu of the date pager). Instead it holds "Archive page", which replaces the archive icon button
next to it.

## Non-Goals

- No change to the page menu, the dialog "Archived pages" or restoring a page.
- No merge to `main`.

## Acceptance Criteria

1. "More" holds only "Archive page" with the archive icon; the archive icon button is gone.
2. On today's page the entry is disabled with the hint "Today’s page", on an archived page with
   "Archived".
3. "Archive page" archives right away without a confirmation; the toast with "Undo" stays.
4. `ddev exec npm run lint` and `ddev exec npm run build` are green; check points for 375 px and
   1200 px.

## Open Decisions

Decided by the user:

| Question | Decision |
|---|---|
| Entry on today's or an archived page | Disabled with a hint |
| Confirmation before archiving | None; undo through the toast |
| Label | "Archive page" |

## Checklist

- [x] Plan
- [x] Function: "Archive page" in "More" without confirmation; remove "Archived pages" there and
      `TimesheetArchiveButton`
- [x] Build, check points for 375 px and 1200 px, archive the plan

## Check Points

- [ ] 1200 px: header actions are "New" and "More"; "More" shows "Archive page".
- [ ] Today's page: entry disabled with "Today’s page"; archived page: disabled with "Archived".
- [ ] Another page: "Archive page" archives at once, toast with "Undo" opens the page again.
- [ ] 375 px: header actions fit, menu opens inside the screen.
