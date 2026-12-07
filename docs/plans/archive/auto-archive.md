# Auto-Archive

## Context & Goal

Timesheet pages and Ticket Forge requirements pile up until the user archives
them by hand. Old ones should move to the archive on their own:

- Timesheet: pages whose date lies more than 10 calendar days back.
- Ticket Forge: transferred requirements that the user has not changed for
  more than 10 days.

## Non-Goals

- A background job or cron; archiving happens on loading.
- A toast or any other hint about automatically archived items.
- Special handling of pages with entries not transferred, failed or changed
  since the transfer; the user checks these themselves.
- Auto-archiving requirements with status `draft` or `prepared`.
- A setting or environment variable for the 10 days.
- Changes to the "Archived pages" dialog (still 90 days).

## Acceptance Criteria

- A timesheet page is archived once its date lies more than 10 calendar days
  back (on 07.12. the 26.11. and older), regardless of the transfer state and
  also without entries.
- A restored timesheet page stays visible for 10 calendar days from the
  restore.
- A Ticket Forge requirement with status `transferred` is archived once its
  last change (`updatedAt`) lies more than 10 days back; `draft` and `prepared`
  stay.
- A restored requirement stays visible for 10 days from the restore.
- Archiving happens when the timesheet page or the Forge list loads, including
  `list_requirements` over MCP; no toast, no hint.
- The 10 days are a constant in the code.
- Automatically archived items appear in the archive or the "Archived pages"
  dialog as before.
- `ddev exec npm run lint` passes.

## Open Decisions

- **Calendar days, same cutoff for both areas:** the cutoff is the day 10 days
  before today ("YYYY-MM-DD", local time). A page is archived if its date is
  before the cutoff; a time stamp if it lies before midnight of the cutoff.
- **Timesheet: new field `restoredAt DateTime?` on `TimesheetPage`:** the page
  date never changes, so the restart after a restore needs its own time stamp.
  Set when a page is restored, kept on archiving. A page is archived if its
  date is before the cutoff and `restoredAt` is null or before the cutoff.
  Named in camelCase like the other columns.
- **Forge: the existing `updatedAt`, no new field:** every write to a
  requirement goes back to an action of the user (UI, MCP tools, AI run,
  transfer, unlink, undo, archive). Restoring sets `updatedAt` as well, so the
  10 days start again without extra code. Automatic archiving also sets
  `updatedAt` (Prisma `@updatedAt`), like manual archiving does.
- **Trigger on reading, like `purgeDeletedEntries`:** `findLatestPage` and
  `findPage` archive old timesheet pages first; `findRequirements` archives
  old requirements first, which covers the Forge page and
  `list_requirements`. Rejected: a cron job, since the dev server does not run
  all the time.
- **One constant per area:** `AUTO_ARCHIVE_DAYS = 10` in
  `src/modules/Timesheet/entries.ts` next to `ARCHIVE_LISTED_DAYS` and in
  `src/modules/TicketForge/requirements.ts`.

## Checklist

- [x] Add `restoredAt DateTime?` to `TimesheetPage`, run the migration and restart the dev server
- [x] Timesheet: constant `AUTO_ARCHIVE_DAYS`, set `restoredAt` on restore
- [x] Timesheet: archive old pages in `findLatestPage` and `findPage`
- [x] Forge: constant `AUTO_ARCHIVE_DAYS`, archive old transferred requirements in `findRequirements`
- [x] Check both areas with test data in the browser or via the API
- [x] Lint, commit, move this plan to `docs/plans/archive/`
