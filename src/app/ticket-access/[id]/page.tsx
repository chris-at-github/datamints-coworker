import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { readAttachmentUrlTemplate, readMessageUrlTemplate, readTicketUrlTemplates } from "@/lib/odoo";
import { findDraft } from "@/lib/ticket-access-drafts";
import { findAccess, findAccessLog } from "@/lib/ticket-access-repository";
import type { TicketAccess } from "@/modules/TicketAccess/access";
import { TicketAccessDetail } from "@/modules/TicketAccess/TicketAccessDetail";

const getTitle = (access: TicketAccess) => (access.ticket ? `${access.ticket.number} ${access.ticket.title}` : access.requestedNumber);

export async function generateMetadata({ params }: PageProps<"/ticket-access/[id]">): Promise<Metadata> {
  const access = await findAccess((await params).id);

  return { title: access ? getTitle(access) : "Release not found" };
}

export default async function TicketAccessDetailPage({ params }: PageProps<"/ticket-access/[id]">) {
  // Renders on every request, so status and log are current.
  await connection();
  const { id } = await params;
  const access = await findAccess(id);

  if (!access) {
    notFound();
  }

  const ticketUrlTemplates = readTicketUrlTemplates();
  const recordUrlTemplates = {
    "mail.message": readMessageUrlTemplate(),
    "project.task": ticketUrlTemplates.project,
    "ir.attachment": readAttachmentUrlTemplate(),
  };

  const [log, draft] = await Promise.all([findAccessLog(id), findDraft(id)]);

  return (
    <TicketAccessDetail
      access={access}
      log={log}
      draft={draft}
      ticketUrlTemplates={ticketUrlTemplates}
      recordUrlTemplates={recordUrlTemplates}
    />
  );
}
