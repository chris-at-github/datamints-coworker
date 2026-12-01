import { answerFromOdoo } from "@/lib/odoo-route";
import { readJsonObject } from "@/lib/request";
import { deleteDraft, findDraft, requireActiveTicket, sameRecipients } from "@/lib/ticket-access-drafts";
import { readMessageRecipients, sendCustomerMessage } from "@/lib/ticket-access-odoo";
import { logAccessCall, TicketAccessError } from "@/lib/ticket-access-repository";
import { MESSAGE_SENT_TOOL, type MessageRecipient } from "@/modules/TicketAccess/access";
import { checkMessage } from "@/modules/TicketAccess/message";

type ConfirmedRecipient = Pick<MessageRecipient, "partnerId" | "delivery">;

function isConfirmedRecipients(value: unknown): value is ConfirmedRecipient[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry: unknown) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as ConfirmedRecipient).partnerId === "number" &&
        ["email", "inbox"].includes((entry as ConfirmedRecipient).delivery),
    )
  );
}

// Sends the draft as the user confirmed it in the dialog; body { message,
// recipients } with the text and the recipients the dialog showed. If Odoo's
// recipients changed since, nothing is sent and 409 answers the new list.
export async function POST(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft/send">) {
  const body = await readJsonObject(request);

  if (typeof body?.message !== "string" || !isConfirmedRecipients(body.recipients)) {
    return Response.json({ error: "message must be a string and recipients a list of { partnerId, delivery }" }, { status: 400 });
  }

  const { message, recipients: confirmed } = body as { message: string; recipients: ConfirmedRecipient[] };
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const { ticket } = await requireActiveTicket(id);
      const problem = checkMessage(message);

      if (problem) {
        return Response.json({ error: problem }, { status: 400 });
      }

      if (!(await findDraft(id))) {
        return Response.json({ error: "The release has no draft; it was sent or discarded already." }, { status: 409 });
      }

      const recipients = await readMessageRecipients(ticket);

      if (!sameRecipients(confirmed, recipients)) {
        return Response.json(
          { error: "The recipients changed in Odoo; check the new list and confirm again.", recipients },
          { status: 409 },
        );
      }

      if (recipients.length === 0) {
        return Response.json({ error: "The ticket has no recipients; add followers in Odoo first." }, { status: 409 });
      }

      const messageId = await sendCustomerMessage(ticket, message);

      await deleteDraft(id);
      await logAccessCall({ accessId: id, tool: MESSAGE_SENT_TOOL, number: ticket.number, ok: true, odooModel: "mail.message", odooRecordId: messageId });

      return Response.json({ messageId });
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
