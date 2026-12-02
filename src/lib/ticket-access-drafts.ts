// Server only: the customer message drafts of Ticket Access. Claude Code
// writes a draft, the user edits, sends or discards it; one per release.
import { prisma } from "@/lib/prisma";
import { emitAccessChanged } from "@/lib/ticket-access-events";
import { findAccess, TicketAccessError } from "@/lib/ticket-access-repository";
import type { MessageDraft, MessageRecipient, OpenDraft, TicketAccess } from "@/modules/TicketAccess/access";
import { checkMessage } from "@/modules/TicketAccess/message";
import type { Ticket } from "@/modules/Timesheet/entries";

function requireValidMessage(message: string): void {
  const problem = checkMessage(message);

  if (problem) {
    throw new TicketAccessError(problem);
  }
}

export async function findDraft(accessId: string): Promise<MessageDraft | null> {
  const row = await prisma.ticketAccessDraft.findUnique({ where: { accessId } });

  return row && { message: row.message, draftedAt: row.draftedAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}

// Writes Claude Code's draft and overwrites an open one, also after the user
// edited it; tells whether one was replaced.
export async function writeDraft(accessId: string, message: string): Promise<{ replaced: boolean }> {
  requireValidMessage(message);

  const existing = await prisma.ticketAccessDraft.findUnique({ where: { accessId }, select: { id: true } });
  const now = new Date();

  await prisma.ticketAccessDraft.upsert({
    where: { accessId },
    create: { id: crypto.randomUUID(), accessId, message, draftedAt: now },
    update: { message, draftedAt: now },
  });
  emitAccessChanged();

  return { replaced: existing !== null };
}

// The user's edit of an open draft; draftedAt stays, so it does not notify.
export async function editDraft(accessId: string, message: string): Promise<MessageDraft> {
  requireValidMessage(message);

  const { count } = await prisma.ticketAccessDraft.updateMany({ where: { accessId }, data: { message } });

  if (count === 0) {
    throw new TicketAccessError("The release has no draft.");
  }

  emitAccessChanged();

  return (await findDraft(accessId)) as MessageDraft;
}

export async function deleteDraft(accessId: string): Promise<void> {
  await prisma.ticketAccessDraft.deleteMany({ where: { accessId } });
  emitAccessChanged();
}

// Drafts of active releases waiting for the user, oldest first.
export async function findOpenDrafts(): Promise<OpenDraft[]> {
  const rows = await prisma.ticketAccessDraft.findMany({
    where: { access: { status: "active" } },
    orderBy: { draftedAt: "asc" },
    select: { accessId: true, draftedAt: true, access: { select: { ticket: { select: { number: true, title: true } } } } },
  });

  return rows.map(({ accessId, draftedAt, access }) => ({
    accessId,
    number: access.ticket?.number ?? "",
    title: access.ticket?.title ?? "",
    draftedAt: draftedAt.toISOString(),
  }));
}

// The released ticket of an active release for the draft routes; saving,
// sending and discarding need one.
export async function requireActiveTicket(accessId: string): Promise<{ access: TicketAccess; ticket: Ticket }> {
  const access = await findAccess(accessId);

  if (!access) {
    throw new TicketAccessError("Release not found.");
  }

  if (access.status !== "active" || !access.ticket) {
    throw new TicketAccessError("The release is not active.");
  }

  return { access, ticket: access.ticket };
}

// Recipients compare by partner and delivery, so a follower who switched
// from inbox to email counts as a change too.
export function sameRecipients(first: Pick<MessageRecipient, "partnerId" | "delivery">[], second: MessageRecipient[]): boolean {
  const key = (list: Pick<MessageRecipient, "partnerId" | "delivery">[]) =>
    list
      .map(({ partnerId, delivery }) => `${partnerId}:${delivery}`)
      .sort()
      .join(",");

  return key(first) === key(second);
}
