import { answerFromOdoo } from "@/lib/odoo-route";
import { isIdList, readJsonObject } from "@/lib/request";
import { deleteDraft, editDraft, requireActiveTicket, requireKnownAttachments } from "@/lib/ticket-access-drafts";
import { readMessageAttachments } from "@/lib/ticket-access-odoo";
import { TicketAccessError } from "@/lib/ticket-access-repository";
import { isStageAfterSending, type StageAfterSending } from "@/modules/TicketAccess/access";

// A refusal meant for the user answers 409; anything else stays an error.
function refuse(error: unknown): Response {
  if (error instanceof TicketAccessError) {
    return Response.json({ error: error.message }, { status: 409 });
  }

  throw error;
}

// Saves the user's edit of the open draft; body { message, attachmentIds,
// stageAfterSending } with the Markdown, the ids of the chosen attachments of
// the ticket and the stage after sending.
export async function PUT(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft">) {
  const body = await readJsonObject(request);

  if (typeof body?.message !== "string" || !isIdList(body.attachmentIds) || !isStageAfterSending(body.stageAfterSending)) {
    return Response.json(
      { error: "message must be a string, attachmentIds a list of ids and stageAfterSending unchanged, acceptance or waiting" },
      { status: 400 },
    );
  }

  const { message, attachmentIds, stageAfterSending } = body as {
    message: string;
    attachmentIds: number[];
    stageAfterSending: StageAfterSending;
  };
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);

      requireKnownAttachments(attachmentIds, await readMessageAttachments(ticket));

      return Response.json({ draft: await editDraft(id, message, { attachmentIds, stageAfterSending }) });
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
