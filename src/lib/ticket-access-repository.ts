// Server only: the releases of Ticket Access and the log of their MCP calls.
import type { Prisma } from "@/generated/prisma/client";
import { callOdoo } from "@/lib/odoo-client";
import { prisma } from "@/lib/prisma";
import { emitAccessChanged } from "@/lib/ticket-access-events";
import { findTicketsByNumber, storeTicket } from "@/lib/ticket-picker";
import { TICKET_SELECT, toTicket } from "@/lib/timesheet-repository";
import {
  type AccessCandidate,
  type AccessLogEntry,
  type AccessStatus,
  type PendingRequest,
  RELEASE_GRANTED_TOOL,
  RELEASE_REVOKED_TOOL,
  type TicketAccess,
  toTicketDigits,
} from "@/modules/TicketAccess/access";
import { getRowKey } from "@/modules/TicketPicker/tickets";
import type { TicketType } from "@/modules/Timesheet/entries";

const ACCESS_QUERY = {
  omit: { ticketId: true, parentTicketId: true, parentId: true },
  include: {
    ticket: { select: TICKET_SELECT },
    parentTicket: { select: TICKET_SELECT },
    parent: { select: { id: true, ticket: { select: TICKET_SELECT } } },
    draft: { select: { draftedAt: true } },
  },
} as const;

type AccessRow = Prisma.TicketAccessGetPayload<typeof ACCESS_QUERY>;

const iso = (date: Date | null) => date?.toISOString() ?? null;

// Only the application writes status and candidates, so the casts hold.
function toAccess({
  status,
  candidates,
  ticket,
  parentTicket,
  parent,
  requestedAt,
  grantedAt,
  revokedAt,
  lastActivityAt,
  draft,
  ...values
}: AccessRow): TicketAccess {
  return {
    ...values,
    status: status as AccessStatus,
    candidates: candidates ? (JSON.parse(candidates) as AccessCandidate[]) : [],
    ticket: ticket && toTicket(ticket),
    parentTicket: parentTicket && toTicket(parentTicket),
    parent: parent && { id: parent.id, ticket: parent.ticket && toTicket(parent.ticket) },
    requestedAt: requestedAt.toISOString(),
    grantedAt: iso(grantedAt),
    revokedAt: iso(revokedAt),
    lastActivityAt: iso(lastActivityAt),
    draftedAt: iso(draft?.draftedAt ?? null),
  };
}

// An error meant for the caller, e.g. an unknown ticket number; the MCP tools
// and routes pass its message on unchanged.
export class TicketAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TicketAccessError";
  }
}

function requireDigits(number: string): string {
  const digits = toTicketDigits(number);

  if (!digits) {
    throw new TicketAccessError(`"${number}" is not a ticket number; pass e.g. "O-8793" or "8793".`);
  }

  return digits;
}

// Pending and active releases first, each group latest first.
export async function findAccesses(): Promise<TicketAccess[]> {
  const rows = await prisma.ticketAccess.findMany({ orderBy: { requestedAt: "desc" }, ...ACCESS_QUERY });
  const order: Record<string, number> = { pending: 0, active: 1, revoked: 2 };

  return rows.map(toAccess).sort((first, second) => order[first.status] - order[second.status]);
}

export async function findAccess(id: string): Promise<TicketAccess | null> {
  const row = await prisma.ticketAccess.findUnique({ where: { id }, ...ACCESS_QUERY });

  return row && toAccess(row);
}

// The requests waiting for the user with the titles of their matching
// tickets, oldest first, so notifications follow the order of the requests.
export async function findPendingRequests(): Promise<PendingRequest[]> {
  const rows = await prisma.ticketAccess.findMany({
    where: { status: "pending" },
    orderBy: { requestedAt: "asc" },
    select: { id: true, requestedNumber: true, candidates: true },
  });

  return rows.map(({ id, requestedNumber, candidates }) => {
    const matches = candidates ? (JSON.parse(candidates) as AccessCandidate[]) : [];

    return { id, number: matches[0]?.number ?? requestedNumber, titles: matches.map((match) => match.title) };
  });
}

// A pending or active release for one of the tickets, so a second request
// returns it instead of creating another one.
async function findOpenAccess(candidates: AccessCandidate[]): Promise<TicketAccess | null> {
  const keys = new Set(candidates.map(getRowKey));
  const open = (await findAccesses()).filter((access) => access.status !== "revoked");

  return (
    open.find((access) =>
      access.ticket ? keys.has(getRowKey(access.ticket)) : access.candidates.some((candidate) => keys.has(getRowKey(candidate))),
    ) ?? null
  );
}

// Looks the number up as helpdesk ticket and as project task and stores a
// pending request with the matches; fails if Odoo has neither. A type limits
// the lookup, e.g. to request the helpdesk ticket of a number whose task is
// already released.
export async function requestAccess(number: string, type?: TicketType): Promise<TicketAccess> {
  const digits = requireDigits(number);
  const found = (await findTicketsByNumber(digits)).filter((ticket) => !type || ticket.type === type);
  const candidates: AccessCandidate[] = found.map(
    ({ type, odooId, number: ticketNumber, title, context, info }) => ({ type, odooId, number: ticketNumber, title, context, info }),
  );

  if (candidates.length === 0) {
    throw new TicketAccessError(
      type
        ? `No ${type === "helpdesk" ? "helpdesk ticket" : "project task"} with the number ${digits} found in Odoo.`
        : `No helpdesk ticket and no project task with the number ${digits} found in Odoo.`,
    );
  }

  const existing = await findOpenAccess(candidates);

  if (existing) {
    return existing;
  }

  const row = await prisma.ticketAccess.create({
    data: { id: crypto.randomUUID(), requestedNumber: number.trim(), candidates: JSON.stringify(candidates) },
    ...ACCESS_QUERY,
  });

  emitAccessChanged();

  return toAccess(row);
}

// The parent task in Odoo of a project task, stored like the ticket itself;
// helpdesk tickets have no parent.
async function storeParentTicket(candidate: Pick<AccessCandidate, "type" | "odooId">) {
  if (candidate.type !== "project") {
    return null;
  }

  const [task] = await callOdoo<{ parent_id: [number, string] | false }[]>("project.task", "read", {
    ids: [candidate.odooId],
    fields: ["parent_id"],
  });

  return task?.parent_id ? storeTicket("project", task.parent_id[0]) : null;
}

// Grants a pending request for the chosen candidate; the choice is only
// needed if the number matched several tickets. Returns the existing release
// if the ticket already has an active one, and closes the request.
export async function grantAccess(id: string, candidateKey?: string): Promise<TicketAccess | null> {
  const access = await findAccess(id);

  if (!access) {
    return null;
  }

  if (access.status !== "pending") {
    throw new TicketAccessError("Only a pending request can be granted.");
  }

  const candidate =
    access.candidates.length === 1 && !candidateKey
      ? access.candidates[0]
      : access.candidates.find((entry) => getRowKey(entry) === candidateKey);

  if (!candidate) {
    throw new TicketAccessError("Choose one of the matching tickets.");
  }

  const ticket = await storeTicket(candidate.type, candidate.odooId);

  if (!ticket) {
    throw new TicketAccessError(`Ticket ${candidate.number} is no longer available in Odoo.`);
  }

  const active = await prisma.ticketAccess.findFirst({ where: { ticketId: ticket.id, status: "active" }, ...ACCESS_QUERY });
  const now = new Date();

  if (active) {
    await prisma.ticketAccess.update({ where: { id }, data: { status: "revoked", revokedAt: now, candidates: "" } });
    emitAccessChanged();

    return toAccess(active);
  }

  const parentTicketId = (await storeParentTicket(candidate))?.id ?? null;
  const [row] = await prisma.$transaction([
    prisma.ticketAccess.update({
      where: { id },
      data: { status: "active", ticketId: ticket.id, parentTicketId, candidates: "", grantedAt: now },
      ...ACCESS_QUERY,
    }),
    createLogEntry(id, RELEASE_GRANTED_TOOL, ticket.number, now),
  ]);

  emitAccessChanged();

  return toAccess(row);
}

// Revokes a pending or active release; every further call fails.
export async function revokeAccess(id: string): Promise<TicketAccess | null> {
  const access = await findAccess(id);

  if (!access) {
    return null;
  }

  if (access.status === "revoked") {
    return access;
  }

  const now = new Date();
  const update = prisma.ticketAccess.update({ where: { id }, data: { status: "revoked", revokedAt: now }, ...ACCESS_QUERY });
  // Rejecting a pending request is no release that ends, so it gets no entry.
  const [row] =
    access.status === "active" && access.ticket
      ? await prisma.$transaction([update, createLogEntry(id, RELEASE_REVOKED_TOOL, access.ticket.number, now)])
      : [await update];

  emitAccessChanged();

  return toAccess(row);
}

export async function findActiveAccesses(): Promise<TicketAccess[]> {
  const rows = await prisma.ticketAccess.findMany({ where: { status: "active" }, orderBy: { grantedAt: "desc" }, ...ACCESS_QUERY });

  return rows.map(toAccess);
}

// The active releases whose ticket has this number; two if a helpdesk ticket
// and a task share the number.
export async function findActiveAccessesByNumber(number: string): Promise<TicketAccess[]> {
  const digits = requireDigits(number);
  const rows = await prisma.ticketAccess.findMany({
    where: { status: "active", ticket: { number: digits } },
    ...ACCESS_QUERY,
  });

  return rows.map(toAccess);
}

export type AccessCall = {
  accessId: string | null;
  tool: string;
  number?: string;
  ok: boolean;
  error?: string;
  detail?: string;
  odooModel?: string;
  odooRecordId?: number | null;
};

// A log entry of the Co-Worker itself, e.g. granting; unlike logAccessCall it
// keeps the last communication with Claude Code.
const createLogEntry = (accessId: string, tool: string, number: string, createdAt: Date) =>
  prisma.ticketAccessLog.create({ data: { id: crypto.randomUUID(), accessId, tool, number, ok: true, createdAt } });

// Logs an MCP call and updates the last communication of its release.
export async function logAccessCall({ accessId, ...values }: AccessCall): Promise<void> {
  const now = new Date();

  await prisma.$transaction([
    prisma.ticketAccessLog.create({ data: { id: crypto.randomUUID(), accessId, ...values, createdAt: now } }),
    ...(accessId ? [prisma.ticketAccess.update({ where: { id: accessId }, data: { lastActivityAt: now } })] : []),
  ]);
  emitAccessChanged();
}

export async function findAccessLog(accessId: string): Promise<AccessLogEntry[]> {
  const rows = await prisma.ticketAccessLog.findMany({
    where: { accessId },
    orderBy: { createdAt: "desc" },
    omit: { accessId: true },
  });

  return rows.map(({ createdAt, ...values }) => ({ ...values, createdAt: createdAt.toISOString() }));
}

// The Odoo records of a model created through Ticket Access according to the
// log, e.g. the notes posted on a ticket or the subtasks created below it. With
// a ticket only those created through its releases count; all of its releases
// do, so they stay own records after a new release.
export async function findCreatedRecordIds(odooModel: string, ticketId?: string): Promise<Set<number>> {
  const rows = await prisma.ticketAccessLog.findMany({
    where: { ok: true, odooModel, odooRecordId: { not: null }, ...(ticketId ? { access: { ticketId } } : {}) },
    select: { odooRecordId: true },
  });

  return new Set(rows.flatMap(({ odooRecordId }) => (odooRecordId === null ? [] : [odooRecordId])));
}

// The release of a subtask created through the tools: active at once and
// linked to the release of its parent task.
export async function createSubtaskAccess(parent: TicketAccess, odooId: number): Promise<TicketAccess> {
  const ticket = await storeTicket("project", odooId);

  if (!ticket) {
    throw new TicketAccessError(`The subtask ${odooId} was created, but Odoo does not find it.`);
  }

  const now = new Date();
  const row = await prisma.ticketAccess.create({
    data: {
      id: crypto.randomUUID(),
      status: "active",
      requestedNumber: ticket.number,
      ticketId: ticket.id,
      parentTicketId: parent.ticket?.id ?? null,
      parentId: parent.id,
      requestedAt: now,
      grantedAt: now,
    },
    ...ACCESS_QUERY,
  });

  emitAccessChanged();

  return toAccess(row);
}

// Releases a ticket without a request by Claude Code, e.g. one just created
// through Ticket Forge: returns the active release if there is one, grants a
// pending request that matched the ticket, or creates an active release.
export async function releaseTicket(type: TicketType, odooId: number): Promise<TicketAccess> {
  const ticket = await storeTicket(type, odooId);

  if (!ticket) {
    throw new TicketAccessError(`The ticket ${odooId} is not available in Odoo.`);
  }

  const key = getRowKey(ticket);
  const open = (await findAccesses()).filter((access) => access.status !== "revoked");
  const active = open.find((access) => access.status === "active" && access.ticket?.id === ticket.id);

  if (active) {
    return active;
  }

  const pending = open.find(
    (access) => access.status === "pending" && access.candidates.some((candidate) => getRowKey(candidate) === key),
  );

  if (pending) {
    const granted = await grantAccess(pending.id, key);

    if (granted) {
      return granted;
    }
  }

  const now = new Date();
  const row = await prisma.ticketAccess.create({
    data: {
      id: crypto.randomUUID(),
      status: "active",
      requestedNumber: ticket.number,
      ticketId: ticket.id,
      parentTicketId: (await storeParentTicket(ticket))?.id ?? null,
      requestedAt: now,
      grantedAt: now,
    },
    ...ACCESS_QUERY,
  });

  emitAccessChanged();

  return toAccess(row);
}
