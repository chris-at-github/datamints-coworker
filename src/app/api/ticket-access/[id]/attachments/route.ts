import { answerFromOdoo } from "@/lib/odoo-route";
import { requireActiveTicket } from "@/lib/ticket-access-drafts";
import { readMessageAttachments } from "@/lib/ticket-access-odoo";
import { TicketAccessError } from "@/lib/ticket-access-repository";

// The attachments of the ticket that can be sent with the customer message,
// read from Odoo on every call, so a reload shows files changed in Odoo.
export async function GET(_request: Request, { params }: RouteContext<"/api/ticket-access/[id]/attachments">) {
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);

      return Response.json({ attachments: await readMessageAttachments(ticket) });
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
