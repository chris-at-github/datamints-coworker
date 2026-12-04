import type { Metadata } from "next";
import { connection } from "next/server";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { TICKET_ACCESS_AREA } from "@/lib/areas";
import { findAccesses } from "@/lib/ticket-access-repository";
import { groupAccesses } from "@/modules/TicketAccess/access-groups";
import { TicketAccessList } from "@/modules/TicketAccess/TicketAccessList";

// "(3) Ticket Access" while something needs the user, so the browser tab shows it.
export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const count = groupAccesses(await findAccesses()).needs.length;

  return { title: count > 0 ? `(${count}) ${TICKET_ACCESS_AREA.name}` : TICKET_ACCESS_AREA.name };
}

export default async function TicketAccessPage() {
  // Renders on every request, so the list is current.
  await connection();

  return (
    <>
      <PageHeader title={TICKET_ACCESS_AREA.name} />
      <TicketAccessList accesses={await findAccesses()} />
    </>
  );
}
