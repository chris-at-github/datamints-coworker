import { answerFromOdoo } from "@/lib/odoo-route";
import { requireActiveTicket } from "@/lib/ticket-access-drafts";
import { readMessageRecipients } from "@/lib/ticket-access-odoo";
import { TicketAccessError } from "@/lib/ticket-access-repository";

// Who would get a customer message right now, read from Odoo on every call,
// so a reload shows followers changed in Odoo.
export async function GET(_request: Request, { params }: RouteContext<"/api/ticket-access/[id]/recipients">) {
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);

      return Response.json({ recipients: await readMessageRecipients(ticket) });
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
