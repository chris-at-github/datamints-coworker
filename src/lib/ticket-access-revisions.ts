// Server only: the editable fields of a released ticket as Claude Code last
// read them, to refuse an update over a change made in Odoo meanwhile, and the
// previous values of updates, to restore them without loss.
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { TicketAccessError } from "@/lib/ticket-access-repository";

export const EDITABLE_FIELDS = ["title", "description", "internalDescription"] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];

// The raw Odoo values: the title as text, the descriptions as HTML; "" if empty.
export type FieldValues = Record<EditableField, string>;

export type Revision = { id: string; createdAt: string; fields: EditableField[] };

const REVISION_LIFETIME_MS = 24 * 60 * 60 * 1000;

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

// Called after every read with all fields and after every write with the
// written ones; the others keep their hashes, so a change made in Odoo to a
// field Claude Code did not write still counts as unread.
export async function storeReadHashes(
  accessId: string,
  values: FieldValues,
  fields: readonly EditableField[] = EDITABLE_FIELDS,
): Promise<void> {
  const row = await prisma.ticketAccess.findUnique({ where: { id: accessId }, select: { readHashes: true } });
  const hashes = {
    ...(row?.readHashes ? (JSON.parse(row.readHashes) as Partial<FieldValues>) : {}),
    ...Object.fromEntries(fields.map((field) => [field, hash(values[field])])),
  };

  await prisma.ticketAccess.update({ where: { id: accessId }, data: { readHashes: JSON.stringify(hashes) } });
}

// The fields that changed in Odoo since Claude Code last read or wrote them;
// null if it never read the ticket through this release.
export async function findChangedFields(accessId: string, current: FieldValues): Promise<EditableField[] | null> {
  const row = await prisma.ticketAccess.findUnique({ where: { id: accessId }, select: { readHashes: true } });

  if (!row?.readHashes) {
    return null;
  }

  const hashes = JSON.parse(row.readHashes) as Partial<FieldValues>;

  return EDITABLE_FIELDS.filter((field) => hashes[field] !== hash(current[field]));
}

// Deletes the revisions older than a day; called before revisions are used,
// since there is no scheduler.
async function cleanupExpiredRevisions(): Promise<void> {
  await prisma.ticketAccessRevision.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

export async function createRevision(accessId: string, previous: Partial<FieldValues>): Promise<Revision> {
  await cleanupExpiredRevisions();

  const now = new Date();
  const row = await prisma.ticketAccessRevision.create({
    data: {
      id: crypto.randomUUID(),
      accessId,
      values: JSON.stringify(previous),
      createdAt: now,
      expiresAt: new Date(now.getTime() + REVISION_LIFETIME_MS),
    },
  });

  return { id: row.id, createdAt: row.createdAt.toISOString(), fields: Object.keys(previous) as EditableField[] };
}

// Removes a revision whose update failed.
export async function deleteRevision(id: string): Promise<void> {
  await prisma.ticketAccessRevision.deleteMany({ where: { id } });
}

// The revisions of the last day, latest first.
export async function findRevisions(accessId: string): Promise<Revision[]> {
  await cleanupExpiredRevisions();

  const rows = await prisma.ticketAccessRevision.findMany({ where: { accessId }, orderBy: { createdAt: "desc" } });

  return rows.map(({ id, createdAt, values }) => ({
    id,
    createdAt: createdAt.toISOString(),
    fields: Object.keys(JSON.parse(values) as Partial<FieldValues>) as EditableField[],
  }));
}

// The previous values of a revision of this release.
export async function findRevisionValues(id: string, accessId: string): Promise<Partial<FieldValues>> {
  await cleanupExpiredRevisions();

  const row = await prisma.ticketAccessRevision.findFirst({ where: { id, accessId } });

  if (!row) {
    throw new TicketAccessError(`Revision ${id} is unknown, expired or belongs to another ticket; see the revisions in ticket_access_read.`);
  }

  return JSON.parse(row.values) as Partial<FieldValues>;
}
