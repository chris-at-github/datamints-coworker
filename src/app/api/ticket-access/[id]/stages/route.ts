import { answerFromOdoo } from "@/lib/odoo-route";
import { requireActiveTicket } from "@/lib/ticket-access-drafts";
import { readStageChoice } from "@/lib/ticket-access-stage";
import { TicketAccessError } from "@/lib/ticket-access-repository";

// The ticket's current stage and the stages it can go to after sending,
// besides "unchanged"; read from Odoo on every call.
export async function GET(_request: Request, { params }: RouteContext<"/api/ticket-access/[id]/stages">) {
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);

      return Response.json(await readStageChoice(ticket));
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
