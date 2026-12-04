// Shared by server and browser: how the overview groups and orders the releases.
import { minutesSince } from "@/lib/date";
import type { TicketAccess } from "./access";

// A call within these minutes counts as "active right now".
const LIVE_MINUTES = 5;
// Active releases without activity for longer move into their own collapsible.
export const IDLE_HOURS = 24;

// The last thing that happened: a call, else the grant, else the request.
export const lastActivity = (access: TicketAccess) => access.lastActivityAt ?? access.grantedAt ?? access.requestedAt;

export const isLive = (isoString: string | null) => isoString !== null && minutesSince(isoString) <= LIVE_MINUTES;

export const isIdle = (access: TicketAccess) => minutesSince(lastActivity(access)) > IDLE_HOURS * 60;

// A pending request or an active release with a customer message draft to check.
export const needsUser = (access: TicketAccess) =>
  access.status === "pending" || (access.status === "active" && access.draftedAt !== null);

const newestFirst = (date: (access: TicketAccess) => string) => (first: TicketAccess, second: TicketAccess) =>
  date(second).localeCompare(date(first));

export type AccessGroups = {
  // Pending requests (latest first), then active releases with a draft.
  needs: TicketAccess[];
  // All active releases, latest activity first; the tab "Active" shows them.
  allActive: TicketAccess[];
  // Active releases without a draft, latest activity first; "All" shows the others under "Needs you".
  active: TicketAccess[];
  // Latest first.
  revoked: TicketAccess[];
};

export function groupAccesses(accesses: TicketAccess[]): AccessGroups {
  const pending = accesses.filter((access) => access.status === "pending").sort(newestFirst((access) => access.requestedAt));
  const drafted = accesses.filter((access) => access.status === "active" && access.draftedAt !== null);
  const allActive = accesses.filter((access) => access.status === "active").sort(newestFirst(lastActivity));
  const revoked = accesses
    .filter((access) => access.status === "revoked")
    .sort(newestFirst((access) => access.revokedAt ?? access.requestedAt));

  return {
    needs: [...pending, ...drafted],
    allActive,
    active: allActive.filter((access) => access.draftedAt === null),
    revoked,
  };
}

// Releases with recent activity and the idle ones, which go into a collapsible.
export const splitIdle = (accesses: TicketAccess[]) => ({
  recent: accesses.filter((access) => !isIdle(access)),
  idle: accesses.filter(isIdle),
});

// A parent release and the subtask releases Claude Code created below it form one card;
// a subtask whose parent is not in the list stands alone.
export function nestAccesses(accesses: TicketAccess[]): TicketAccess[][] {
  const ids = new Set(accesses.map((access) => access.id));

  return accesses
    .filter((access) => !(access.parent && ids.has(access.parent.id)))
    .map((parent) => [parent, ...accesses.filter((access) => access.parent?.id === parent.id)]);
}

// Pending requests for a ticket whose release was revoked before; the user sees that Claude Code asks again.
export function findAskedAgain(accesses: TicketAccess[]): Set<string> {
  const revokedTickets = accesses
    .filter((access) => access.status === "revoked" && access.ticket)
    .map((access) => `${access.ticket!.type}-${access.ticket!.odooId}`);

  return new Set(
    accesses
      .filter((access) => access.status === "pending" && access.candidates.length === 1)
      .filter((access) => revokedTickets.includes(`${access.candidates[0].type}-${access.candidates[0].odooId}`))
      .map((access) => access.id),
  );
}
