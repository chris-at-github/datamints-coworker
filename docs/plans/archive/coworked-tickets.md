# Coworked Tickets

## Context & Goal

The ticket picker gets a list "Coworked" with the latest tickets the Co-Worker
worked on: tickets that Ticket Forge created or updated by a transfer, and
tickets released in Ticket Access. It saves searching for tickets that were just
handled with Claude Code, e.g. to book time on them.

## Non-Goals

- No Odoo request for the list, so no stage filter: closed tickets appear too.
- No kind of activity in the info column ("Created", "Note", …), only the date.
- No change to the other lists of the picker.

## Acceptance Criteria

- [x] The group "Personal" of the ticket picker has the entry "Coworked" with
      the lucide `BotIcon`, between "Recently booked" and "Recently worked".
- [x] The list shows at most 20 tickets, the latest activity first.
- [x] Ticket Forge: every ticket linked to a transferred requirement appears,
      created or updated; archived requirements count. The activity is the time
      of the latest transfer.
- [x] Ticket Access: every ticket of a granted release appears, also if the
      release was revoked later, including subtasks created through the
      Co-Worker. Pending or rejected requests do not appear. The activity is the
      last activity of the release, without activity the time it was granted.
- [x] A ticket from several sources (both areas, several releases or
      requirements) appears exactly once with its latest activity.
- [x] Closed tickets appear too; the list loads without an Odoo request.
- [x] The info column shows the date of the latest activity as `YYYY-MM-DD`,
      like "Recently booked".
- [x] Like the other lists, a ticket can be picked and starred, and the filter
      works; the list has an empty text and its own text if no ticket matches.
- [x] The entry appears in the timesheet and in the target selection of Ticket
      Forge; when chosen, the picker opens on it again the next time.
- [x] `ddev exec npm run lint` passes without findings.

## Open Decisions

**Name "Coworked".** Fits "Recently booked" and "Recently worked" and points to
the Co-Worker. Rejected: "Co-Worker" (names the app, not the list).

**Sources in the local tables.** `Requirement.ticketId` with `transferredAt`
(set by every transfer, cleared by unlinking) and `TicketAccess.ticketId` with
`lastActivityAt ?? grantedAt`. Revoked releases still have `grantedAt`; pending
or rejected requests have none, so `grantedAt != null` is the filter. Rejected:
counting only releases with a write (note, draft, subtask), because time is
booked on tickets that were only read, too.

**Deduplication in code.** Both queries are read with a limit of 200 each,
merged, sorted by activity and reduced to the first 20 distinct tickets, like
`findRecentlyBooked`. Rejected: one SQL query with `UNION` and `MAX` via
`$queryRaw` (bypasses the typed Prisma queries for a small amount of rows).

**Local date.** The date comes from `formatDate` in `src/lib/date.ts`, which
uses local time; `toISOString()` could be off by a day.

## Checklist

- [x] `findCoworked()` in `src/lib/ticket-picker.ts`
- [x] Route `GET /api/tickets/coworked`
- [x] `getCoworked()` in the `TicketSource` of `src/modules/TicketPicker/api.ts`
- [x] View "coworked" with `BotIcon` in the navigation and its list panel in
      `TicketPicker.tsx`
- [x] Lint and check the endpoint against the database
- [x] Check in the browser (timesheet and Ticket Forge)
