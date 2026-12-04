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
  // Active releases without a draft, latest activity first.
  active: TicketAccess[];
  recent: TicketAccess[];
  idle: TicketAccess[];
  // Latest first.
  revoked: TicketAccess[];
};

export function groupAccesses(accesses: TicketAccess[]): AccessGroups {
  const pending = accesses.filter((access) => access.status === "pending").sort(newestFirst((access) => access.requestedAt));
  const drafted = accesses.filter((access) => access.status === "active" && access.draftedAt !== null);
  const active = accesses
    .filter((access) => access.status === "active" && access.draftedAt === null)
    .sort(newestFirst(lastActivity));
  const revoked = accesses
    .filter((access) => access.status === "revoked")
    .sort(newestFirst((access) => access.revokedAt ?? access.requestedAt));

  return {
    needs: [...pending, ...drafted],
    active,
    recent: active.filter((access) => !isIdle(access)),
    idle: active.filter(isIdle),
    revoked,
  };
}

// A parent release and the subtask releases Claude Code created below it form one card;
// a subtask whose parent is not in the list stands alone.
export function nestAccesses(accesses: TicketAccess[]): TicketAccess[][] {
  const ids = new Set(accesses.map((access) => access.id));

  return accesses
    .filter((access) => !(access.parent && ids.has(access.parent.id)))
    .map((parent) => [parent, ...accesses.filter((access) => access.parent?.id === parent.id)]);
}
