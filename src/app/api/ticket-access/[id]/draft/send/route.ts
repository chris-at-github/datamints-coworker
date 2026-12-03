import { answerFromOdoo } from "@/lib/odoo-route";
import { isIdList, readJsonObject } from "@/lib/request";
import { deleteDraft, findDraft, findMissingAttachments, requireActiveTicket, sameRecipients } from "@/lib/ticket-access-drafts";
import { readMessageAttachments, readMessageRecipients, sendCustomerMessage } from "@/lib/ticket-access-odoo";
import { logAccessCall, TicketAccessError } from "@/lib/ticket-access-repository";
import { applyStageAfterSending, changeStageLogged, isStageOffered } from "@/lib/ticket-access-stage";
import { isStageAfterSending, MESSAGE_SENT_TOOL, type MessageRecipient, type StageAfterSending } from "@/modules/TicketAccess/access";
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
// attachmentIds, stageAfterSending, recipients } with the text, the chosen
// attachments, the stage after sending and the recipients the dialog showed.
// If Odoo's recipients changed or a chosen attachment is gone since, nothing
// is sent and 409 answers the new state. The stage changes after sending; a
// failure there answers a hint, since the message is out already.
export async function POST(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/draft/send">) {
  const body = await readJsonObject(request);

  if (
    typeof body?.message !== "string" ||
    !isIdList(body.attachmentIds) ||
    !isStageAfterSending(body.stageAfterSending) ||
    !isConfirmedRecipients(body.recipients)
  ) {
    return Response.json(
      {
        error:
          "message must be a string, attachmentIds a list of ids, stageAfterSending unchanged, acceptance, waiting or stage-<id> " +
          "and recipients a list of { partnerId, delivery }",
      },
      { status: 400 },
    );
  }

  const { message, attachmentIds, stageAfterSending, recipients: confirmed } = body as {
    message: string;
    attachmentIds: number[];
    stageAfterSending: StageAfterSending;
    recipients: ConfirmedRecipient[];
  };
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

      const [recipients, attachments, isStageAvailable] = await Promise.all([
        readMessageRecipients(ticket),
        readMessageAttachments(ticket),
        isStageOffered(ticket, stageAfterSending),
      ]);

      if (!isStageAvailable) {
        return Response.json({ error: "The chosen stage is no longer offered; choose another one." }, { status: 409 });
      }

      if (findMissingAttachments(attachmentIds, attachments).length > 0) {
        return Response.json(
          { error: "A chosen attachment is no longer in the ticket; check the attachments and confirm again.", attachments },
          { status: 409 },
        );
      }

      if (!sameRecipients(confirmed, recipients)) {
        return Response.json(
          { error: "The recipients changed in Odoo; check the new list and confirm again.", recipients },
          { status: 409 },
        );
      }

      if (recipients.length === 0) {
        return Response.json({ error: "The ticket has no recipients; add followers in Odoo first." }, { status: 409 });
      }

      const messageId = await sendCustomerMessage(ticket, message, attachmentIds);

      await deleteDraft(id);
      await logAccessCall({ accessId: id, tool: MESSAGE_SENT_TOOL, number: ticket.number, ok: true, odooModel: "mail.message", odooRecordId: messageId });

      const stage = await changeStageLogged(id, ticket, () => applyStageAfterSending(ticket, stageAfterSending));

      return Response.json({ messageId, stageHint: stage.hint });
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
