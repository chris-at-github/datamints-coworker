# Release Forge Tickets for Claude Code

## Context & Goal

A ticket created through Ticket Forge often needs a Ticket Access release
right afterwards, so Claude Code can work on it. Today Claude Code has to
request the release first and the user grants it in Ticket Access.

The Odoo panel of a requirement gets a checkbox that releases the ticket for
Claude Code with the transfer. The user's transfer is the explicit action a
release needs, so no request by Claude Code is necessary.

## Non-Goals

- A release for tickets that existed before the transfer (transfer into an
  existing ticket); such a ticket may already have a customer conversation.
- Showing the release in the Odoo panel after the transfer (no link to
  Ticket Access).
- Marking the origin of the release in Ticket Access.
- Revoking the release when the requirement is unlinked from its ticket.
- Setting a release through MCP; the Ticket Forge tools stay unchanged and
  Claude Code still has no tool that grants a release.
- Releases that expire.

## Acceptance Criteria

1. The Odoo panel of a requirement has a checkbox "Release for Claude Code"
   next to "Include original" (English like the rest of the UI).
2. The checkbox shows when a **new** ticket is created (target is a team or
   project) and on "Transfer again" if this requirement created the ticket. It
   does not show for a transfer into an **existing** ticket.
3. It is off by default. The choice is stored per requirement and restored
   the next time the requirement is opened.
4. If the checkbox is on, a successful transfer creates an **active release**
   for the ticket. It appears in Ticket Access like any other active release,
   and Claude Code can use the ticket without a request.
5. If the ticket already has an active release, the checkbox is **disabled**
   with a hint that the ticket is already released; no second release is
   created.
6. If Claude Code has a **pending request** for the ticket, that request is
   granted instead of creating a new release.
7. If the release fails, the transfer still counts as **successful**; the
   panel shows a hint that the ticket was not released.
8. "Unlink Odoo ticket" keeps the release.
9. No release can be set through MCP; the Ticket Forge tools stay unchanged.
10. `ddev exec npm run lint` passes without findings.

## Open Decisions

### Decided

- **Up-front releases:** `docs/plans/archive/ticket-access.md` lists releases
  without a request by Claude Code as a non-goal. This plan lifts that
  decision for tickets created through Ticket Forge only, because the user's
  transfer is an explicit action on exactly this ticket.
- **Checkbox instead of an automatic release:** most Forge tickets are for
  other developers, and releases never expire; an automatic release would
  leave many unused releases with write access.
- **"Created by this requirement":** `saveTransfer` clears the target group,
  so after the transfer it is unknown whether the ticket was new. A new column
  `createdTicket` remembers it; it is set on the transfer that creates the
  ticket and cleared on unlink.
- **Storing the choice:** a column `releaseTicket` on the requirement, written
  with the transfer like "Include original" (which lives in the transferred
  values). The panel starts with the stored value.
- **Already released:** the requirement carries `ticketReleased` (the linked
  ticket has an active release), read with the requirement, so the panel can
  disable the checkbox without another request.
- **Server check:** the transfer route only releases if the ticket is new or
  was created by this requirement; the checkbox alone is not trusted.
- **Release logic in Ticket Access:** a new `releaseTicket` in
  `ticket-access-repository.ts` returns an existing active release, grants a
  pending request that lists the ticket as candidate, or creates an active
  release (like `createSubtaskAccess`, with the parent task read like on
  granting). It emits the change event, so Ticket Access updates live.
- **Failure of the release:** caught in the transfer; the outcome carries a
  `releaseError` that the panel shows next to the success message. Nothing is
  stored, since the requirement itself was transferred.

## Checklist

- [x] Plan document and branch `feature/forge-ticket-release`
- [x] Schema: `releaseTicket` and `createdTicket` on `Requirement`, migration
- [x] Repository: read `createdTicket`, `releaseTicket` and `ticketReleased`;
      set them in `saveTransfer`, clear `createdTicket` in `unlinkTicket`
- [x] Ticket Access: `releaseTicket` (existing release, pending request, new release)
- [x] Transfer: option `releaseTicket`, server check, release after the transfer,
      `releaseError` in the outcome; route and client API
- [x] Odoo panel: checkbox with visibility, stored value, disabled state with
      hint, message on failure
- [x] Lint and manual check in the browser
- [x] Archive the plan
