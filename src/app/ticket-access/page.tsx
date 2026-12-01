import { connection } from "next/server";
import { findAccesses } from "@/lib/ticket-access-repository";
import { TicketAccessList } from "@/modules/TicketAccess/TicketAccessList";

export default async function TicketAccessPage() {
  // Renders on every request, so the list is current.
  await connection();

  return <TicketAccessList accesses={await findAccesses()} />;
}
