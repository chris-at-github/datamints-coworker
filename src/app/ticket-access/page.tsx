import { connection } from "next/server";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { TICKET_ACCESS_AREA } from "@/lib/areas";
import { findAccesses } from "@/lib/ticket-access-repository";
import { TicketAccessList } from "@/modules/TicketAccess/TicketAccessList";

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
