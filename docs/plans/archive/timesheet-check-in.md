# Timesheet Check-in

## Context & Goal

The team now uses the Odoo chat, so colleagues should see from the morning on
that the user is present. The Co-Worker therefore checks in to Odoo
(`hr.attendance`) when the first entry of today's timesheet page is filled. The
check-in is a placeholder: the transfer in the evening already deletes every own
attendance touching the day, including open ones, and writes the booked blocks
instead.

## Non-Goals

- No check-out from the Co-Worker; the transfer replaces the open check-in.
- No own check-in button and no coupling to "New".
- No check-in for pages of other days (e.g. booking Friday on Saturday).
- No permanent attendance display; only a toast after the check-in.
- No re-check-in after a transfer during the day: the user is absent in Odoo
  from that transfer until the next one writes the blocks (accepted).
- No change to the transfer's attendance logic.

## Acceptance Criteria

- [x] When an entry on a page dated today is filled and Odoo has no own
      attendance for today, a check-in without check-out is created at the
      earliest start of the page's entries (the current time if no entry has a
      start or the earliest start lies ahead).
- [x] If an attendance for today exists already (open or closed), nothing
      happens and no toast is shown.
- [x] Entries on pages of other days never check in.
- [x] Open attendances of previous days are deleted before the check-in.
- [x] After a successful check-in a toast shows "Checked in at HH:MM".
- [x] If the check-in fails, the entry stays saved and an error toast is shown.
- [x] The transfer in the evening replaces the check-in with the booked blocks
      (existing behaviour, only tested).
- [x] `ddev exec npm run lint` passes without findings.

## Open Decisions

- **"Filled" instead of "created":** a new page saves five empty rows right
  away, so creating a row cannot be the trigger. The trigger is the first save
  of an entry that is not empty (`isEntryEmpty`).
- **Separate endpoint:** `POST /api/attendance/check-in` with the page id,
  called by the client after such a save. The entry save stays independent, so
  a failing check-in cannot fail the save, and the client gets a result for the
  toast. Rejected: checking in inside `PUT /api/timesheet-entries/[id]`, whose
  response the client ignores and which runs on every field change.
- **Client guard:** the client asks at most once per mounted page (a ref), so
  typing does not call Odoo on every save. A reload asks again; the server check
  keeps that harmless.
- **Server decides "today":** the server compares the page date with today in
  Odoo's time zone (Europe/Berlin), so a stale browser tab after midnight cannot
  check in for the wrong day.
- **Order on the server:** delete open own attendances with check-in before
  today 00:00, then search own attendances with check-in from today 00:00; if
  none, create the check-in. Deleting first also avoids Odoo's rule that only
  one attendance may be open.
- **Check-in time:** first the current time (answer in phase 1, overwritten by
  the transfer anyway); changed after the first test to the earliest start of
  the page's entries, so Odoo shows the right time during the day already. A
  start in the future is capped at now, Odoo must not get a future check-in.
  The client waits for pending saves first, so the server sees the start of
  the entry that triggers the check-in. If the first filled entry has no start,
  the current time is used and later starts do not move the check-in (the
  transfer corrects it).
- **Result:** `{ outcome: "checked-in", checkIn: "HH:MM" }`, `{ outcome:
  "exists" }`, `{ outcome: "not-today" }` or an error status; only
  "checked-in" and errors show a toast.
- **Shared code:** `checkIn` sits next to `writeAttendance` in
  `timesheet-attendance.ts` and reuses its employee lookup and model constant.
  Day and time in Odoo's time zone come from new helpers in `odoo-datetime.ts`.
- **Failed check-in:** the client asks only once per mounted page, also after a
  failure, so an unreachable Odoo shows one error toast instead of one per save;
  a reload tries again.

## Checklist

- [x] Employee lookup: not needed, `checkIn` lives in the same file as
      `getEmployeeId` (`src/lib/timesheet-attendance.ts`)
- [x] `checkIn(pageId)` in `src/lib/timesheet-attendance.ts`: check page date
      against today in Odoo's time zone, delete open attendances of previous
      days, skip if an attendance today exists, create the check-in
- [x] Route `src/app/api/attendance/check-in/route.ts` (POST, body `{ pageId }`)
- [x] Client: `checkIn` in `src/modules/Timesheet/api.ts`
- [x] `TimesheetPage`: after saving a non-empty entry on today's page, call it
      once per mounted page; toast on success and on error
- [x] Check-in at the earliest start of the page's entries, capped at now
- [x] Manual test against Odoo: first entry today, existing attendance today,
      page of another day, open attendance of yesterday, error case, transfer
      replaces the check-in
- [x] Update `docs/guides/odoo.md` (attendance) after asking the user
- [x] Lint and commit
