import { readCurrentStage } from "@/lib/ticket-access-stage";
import type { Ticket } from "@/modules/Timesheet/entries";

// The ticket's stage as Odoo has it now; "–" without one or if Odoo fails.
// Streams in, so the page does not wait for Odoo.
export async function AccessOdooStage({ ticket }: { ticket: Ticket }) {
  try {
    return (await readCurrentStage(ticket)) || "–";
  } catch (error) {
    console.error(error);

    return "–";
  }
}
