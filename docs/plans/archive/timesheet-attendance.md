# Timesheet Attendance

## Context & Goal

Attendance is recorded in Odoo (`hr.attendance`). Every transfer of timesheet
entries also writes the attendance of that day: one block from the earliest
start to the latest end of the transferred entries, so the worked hours in
Odoo match the booked time. Odoo deducts a break from every attendance, so the
transfer sets the break explicitly. From now on attendance is only entered
through the Co-Worker; what the interface writes is the only truth for a day.

## Non-Goals

- No attendance for entries that are not transferred (also not for entries
  that only have a duration without start and end).
- No immediate recalculation when a transferred entry is deleted or unlinked;
  the attendance follows with the next transfer of that day.
- No permanent attendance display in the timesheet (only a toast).
- No check-in/check-out from the Co-Worker, no attendance for other employees.
- No legal check of the breaks beyond the statutory minimum below.

## Acceptance Criteria

- [x] Every transfer (single or bulk) writes the attendance of the day in Odoo.
      The basis are all transferred, not deleted entries of that day with start
      and end.
- [x] Adjacent entries form one block; a gap of 2 hours or more starts a new
      block.
- [x] Per block: check-in is the earliest start, check-out the latest end plus
      an extension for the break if needed; `break_time` is the sum of the gaps.
      The worked hours in Odoo match the booked time of the block.
- [x] Another transfer updates the attendance of the day; no duplicates,
      surplus blocks are removed.
- [x] Other attendances overlapping the day are deleted, including blocks that
      span several days.
- [x] Times arrive in Odoo as local time Europe/Berlin (stored as UTC).
- [x] If the attendance fails, the transfer of the timesheet lines still
      succeeds and the error is shown.
- [x] After a transfer a toast shows the blocks, e.g. "Attendance 08:00–17:30,
      21:00–22:00".
- [x] `ddev exec npm run lint` passes without findings.

## Open Decisions

- **Gap for a new block:** 2 hours (agreed; 1 hour would also do). A gap of
  exactly 2 hours starts a new block. Kept as a constant.
- **Break per block:** worked time = union of the entry intervals (start–end)
  of the block; gaps = span − worked time. Required break: 45 min if worked
  time > 9 h, 30 min if > 6 h, otherwise 0. `break_time` = max(gaps, required);
  check-out = check-in + worked time + `break_time`. An evening block of one
  hour therefore gets `break_time` 0 (Odoo's default 0.5 would otherwise be
  deducted).
- **Odoo's statutory minimum:** the custom module `odoo_time_extension` deducts
  "whichever is longer" of `break_time` and a statutory minimum. Whether that
  minimum is based on the span or the worked time is unknown. Since our
  `break_time` already covers the minimum based on worked time, it should never
  apply; after writing, the transfer reads `worked_hours` back and reports a
  mismatch in the toast instead of guessing.
- **Start/end vs. duration:** the attendance uses start and end of the entries,
  not their duration field. Entries with overlapping times count once.
- **Current values:** the times are read from the entries at transfer time, not
  from `transferredValues` (which holds no start/end).
- **Overwrite strategy:** delete all own attendances overlapping the day
  (00:00–24:00 local), then create the blocks. Simpler than updating records
  in place and avoids Odoo's overlap check while moving records. Deleting a
  multi-day block also removes the attendance of its other days (accepted by the
  user: no more manual attendance, old blocks are not needed).
- **No blocks:** if no transferred entry of the day has start and end, the
  attendance in Odoo stays untouched, so transferring a duration-only entry
  cannot wipe the day.
- **Failure after delete:** if creating fails after the delete, the day has no
  attendance until the next transfer; the error toast says so.
- **Several pages per day / several days per transfer:** all pages of the date
  count; a transfer with entries of several days writes each day.
- **Employee:** the employee of the API key's user (`hr.employee` with
  `user_id = uid`), looked up once per server process like the user context.
- **Toast:** a separate toast after the transfer toast, success or error.

## Checklist

- [x] Pure function in `src/modules/Timesheet/attendance.ts`: entries → blocks
      (check-in, check-out, break in minutes) with gap and break rules
- [x] Odoo helper for the own employee id and for local time → UTC conversion
      (datetime helpers moved from `ticket-access-odoo.ts` to `odoo-datetime.ts`)
- [x] `src/lib/timesheet-attendance.ts`: load transferred entries of a date,
      delete overlapping attendances, create blocks, read back `worked_hours`
- [x] Call it in `transferEntries` per affected date; extend the API response
      with an attendance result per date (blocks or error)
- [x] Client: `transferEntries` returns the attendance results; toast in
      `TimesheetPage` and `TimesheetEntryDialog`
- [x] Manual test against Odoo: one block, two blocks, no gaps (extension),
      > 9 h, re-transfer, error case
- [x] Update `docs/guides/odoo.md` (attendance) after asking the user
- [x] Lint and commit
