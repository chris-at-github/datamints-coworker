import { answerFromOdoo } from "@/lib/odoo-route";
import { isIdList, readJsonObject } from "@/lib/request";
import { deleteDraft, editDraft, requireActiveTicket, requireKnownAttachments } from "@/lib/ticket-access-drafts";
import { readMessageAttachments } from "@/lib/ticket-access-odoo";
import { TicketAccessError } from "@/lib/ticket-access-repository";

// A refusal meant for the user answers 409; anything else stays an error.
function refuse(error: unknown): Response {
  if (error instanceof TicketAccessError) {
    return Response.json({ error: error.message }, { status: 409 });
  }

  throw error;
}

// Saves the user's edit of the open draft; body { message, attachmentIds }
// with the Markdown and the ids of the chosen attachments of the ticket.
export async function PUT(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft">) {
  const body = await readJsonObject(request);

  if (typeof body?.message !== "string" || !isIdList(body.attachmentIds)) {
    return Response.json({ error: "message must be a string and attachmentIds a list of ids" }, { status: 400 });
  }

  const { message, attachmentIds } = body as { message: string; attachmentIds: number[] };
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);

      requireKnownAttachments(attachmentIds, await readMessageAttachments(ticket));

      return Response.json({ draft: await editDraft(id, message, attachmentIds) });
    } catch (error) {
      return refuse(error);
    }
  });
}

// Discards the open draft; nothing reaches Odoo.
export async function DELETE(_request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft">) {
  const { id } = await params;

  try {
    await requireActiveTicket(id);
    await deleteDraft(id);

    return new Response(null, { status: 204 });
  } catch (error) {
    return refuse(error);
  }
}
