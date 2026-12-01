import { readJsonObject } from "@/lib/request";
import { deleteDraft, editDraft, requireActiveTicket } from "@/lib/ticket-access-drafts";
import { TicketAccessError } from "@/lib/ticket-access-repository";

// A refusal meant for the user answers 409; anything else stays an error.
function refuse(error: unknown): Response {
  if (error instanceof TicketAccessError) {
    return Response.json({ error: error.message }, { status: 409 });
  }

  throw error;
}

// Saves the user's edit of the open draft; body { message } as Markdown.
export async function PUT(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft">) {
  const body = await readJsonObject(request);

  if (typeof body?.message !== "string") {
    return Response.json({ error: "message must be a string" }, { status: 400 });
  }

  const { id } = await params;

  try {
    await requireActiveTicket(id);

    return Response.json({ draft: await editDraft(id, body.message) });
  } catch (error) {
    return refuse(error);
  }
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
