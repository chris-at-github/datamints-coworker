# Ticket Access: Server-Sent Events instead of polling

## Context & Goal

The sidebar polls `/api/ticket-access/pending` every 3 s for the badge count and the browser notifications of Ticket Access. Changes should reach the browser faster and the database should not be read in a fixed interval. The server pushes a change signal over Server-Sent Events (SSE) whenever Ticket Access data changes, whether through the MCP tools of Claude Code or through the UI; the browser then reads `/pending` once and refreshes an open Ticket Access page.

The Co-Worker is an internal single-user tool, usually open in one tab, so the solution stays as simple as possible.

## Non-Goals

- No fallback polling; only the automatic reconnect of `EventSource`.
- No data in the events; they only signal a change.
- No support for several server processes (the in-memory listeners only reach one process).
- No WebSockets or other libraries.
- Investigating why browser notifications did not show on 2026-12-01; the user tests whether it still happens.

## Acceptance Criteria

- A new request or draft shows within about 1 s as badge and notification.
- Without changes the browser does not read the database.
- After a server restart the browser reconnects by itself and catches up on missed changes.
- With several tabs there is only one notification per event.

## Open Decisions

- **Event payload:** only a change signal; the client reads `/pending` once per event (decided by the user, single source of truth).
- **Which changes:** every write of Ticket Access (request, grant, reject/revoke, subtask release, draft written/edited/discarded/sent, logged MCP call), so the badge counts down and open pages refresh as well (decided by the user). Simplest rule: every write function in the repository emits.
- **Live refresh:** an event calls `router.refresh()` while a Ticket Access page is open (decided by the user). The draft panel keeps the user's unsaved text because it is keyed by `draftedAt` and only initializes its state from props.
- **Fallback:** none, only `EventSource` reconnect plus one catch-up read on every (re)open (decided by the user).
- **Listener registry:** a plain `Set` of callbacks on `globalThis` (like the Prisma client), so it survives hot reloading and MCP route and SSE route share it. Rejected: Node `EventEmitter` (more API than needed, max listener warnings).
- **Heartbeat:** an SSE comment every 25 s, so proxies (Traefik) do not close an idle connection.
- **Local change event:** `notifyAccessChanged()` is removed; the server event covers own actions too.
- **Several tabs:** each tab has its own connection; the notification `tag` already lets the browser replace duplicates.

## Checklist

- [x] Add `src/lib/ticket-access-events.ts` with `emitAccessChanged()` and `onAccessChanged(listener)` on a `globalThis` set
- [x] Emit in all write functions of `ticket-access-repository.ts` and `ticket-access-drafts.ts`
- [x] Add the SSE route `src/app/api/ticket-access/events/route.ts` (stream, heartbeat, cleanup on abort)
- [x] Replace polling in `usePendingAccessCount.ts` with `EventSource`; read `/pending` on open and on every event; refresh open Ticket Access pages
- [x] Remove `notifyAccessChanged()` and its calls; update comments (sidebar, `/pending` route)
- [x] Verify: `curl -N` on the stream, badge/notification after an MCP request, no requests while idle, reconnect after dev server restart
- [x] Add guide `docs/guides/sse.md` and link it in `docs/guides/README.md`
- [x] Run lint and commit each section
