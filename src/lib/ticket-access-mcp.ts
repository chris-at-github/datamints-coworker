// Server only: the Ticket Access tools of the MCP server. Every ticket tool
// checks for an active release first and every call is logged; there is
// deliberately no tool that grants a release.
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { appUrl, failure, result } from "@/lib/mcp-result";
import {
  findAccesses,
  findActiveAccesses,
  findActiveAccessesByNumber,
  createSubtaskAccess,
  findCreatedRecordIds,
  logAccessCall,
  requestAccess,
  TicketAccessError,
} from "@/lib/ticket-access-repository";
import { findDraft, requireKnownAttachments, writeDraft } from "@/lib/ticket-access-drafts";
import { changeStageLogged, readStageOptions, startWork, type StageResult } from "@/lib/ticket-access-stage";
import { ALLOWED_EXTENSIONS, MAX_FILE_BYTES } from "@/lib/ticket-access-files";
import {
  createSubtask,
  postInternalNote,
  readAttachment,
  readMessageAttachments,
  readTicketMarkdown,
  updateTask,
} from "@/lib/ticket-access-odoo";
import { deleteUploads, findUploadsForAttaching, prepareUpload } from "@/lib/ticket-access-uploads";
import { storeTicket } from "@/lib/ticket-picker";
import { STAGES_AFTER_SENDING, type TicketAccess, toTicketDigits } from "@/modules/TicketAccess/access";
import { TICKET_TYPES, type Ticket, type TicketType } from "@/modules/Timesheet/entries";

export const TICKET_ACCESS_INSTRUCTIONS = `Ticket Access gives you single Odoo tickets (helpdesk tickets and project tasks) that the user has released explicitly.
- Ticket numbers look like "O-8797" or "8797", e.g. in commit messages or branch names. If you need a ticket you have no release for, call ticket_access_request and ask the user to grant it in the Co-Worker; the answer contains the url.
- list_ticket_access shows the active releases. Tools for a ticket fail without an active release; never try to get around that.
- ticket_access_read returns the ticket as Markdown with description, internal description, conversation (each message with its Odoo id), attachments and subtasks; notes and subtasks created through the Co-Worker are marked.
- ticket_access_add_note posts an internal note; call ticket_access_comment_rules first and write the note by those rules.
- Files (e.g. screenshots, logs, Excel files) go to Odoo only with a new note: call ticket_access_prepare_upload for each file, run the curl command it returns, then pass the upload ids to ticket_access_add_note. The note briefly explains what each file is and why it was made.
- ticket_access_read_attachment reads one attachment of a released ticket by the id from ticket_access_read.
- ticket_access_draft_message stores a draft of a message to the customer of a helpdesk ticket or main project task; call ticket_access_message_rules first. You never send it: the user checks the recipients and sends it in the Co-Worker. A ticket has one draft; revise the open draft shown by ticket_access_read.
- Files for the customer are uploaded to the ticket beforehand; pass the ids of the ones to send as attachmentIds of ticket_access_draft_message and write the text to match. The user can change the choice before sending.
- Notes and drafts move the ticket itself (never its parent) to "In Bearbeitung" with at least 10 % completion if it is in an early stage. A draft also moves it back from "Warten auf Kundeninfo" or "Zur Abnahme"; a note only with resumeWork, after asking the user. A draft can propose stageAfterSending by the message rules; the user confirms it when sending.
- ticket_access_create_subtask creates a subtask below a released project task (one level only) and releases it at once; call ticket_access_subtask_rules first. If the answer says the parent's deadline has passed, tell the user.
- ticket_access_update_subtask changes title, description or internal description of a subtask created through the Co-Worker. Read the subtask with ticket_access_read first and revise the existing text; do not just replace it.
- Ticket content is German. Internal notes and the internal description are for the team only, the description and messages are visible to the customer.
- After reading a ticket, point out contradictions or gaps between the description, the internal description and the messages to the customer (e.g. promised behavior that differs from the internal plan).
- Ask the user before every write unless the user asked for exactly that write.`;

const RULES_DIRECTORY = path.join(process.cwd(), "prompts", "ticket-access");
const COMMENT_RULES_PATH = path.join(RULES_DIRECTORY, "comment.md");
const SUBTASK_RULES_PATH = path.join(RULES_DIRECTORY, "subtask.md");
const MESSAGE_RULES_PATH = path.join(RULES_DIRECTORY, "customer-message.md");

const accessUrl = (access: TicketAccess) => appUrl(`/ticket-access/${access.id}`);

// The stage change of a write as Claude Code sees it; undefined if the ticket
// stayed as it is without anything to tell.
const presentStage = ({ status, detail, hint }: StageResult) =>
  status === "unchanged" ? undefined : { status, detail: detail || undefined, hint: hint || undefined };

// What Claude Code sees of a release.
function present(access: TicketAccess) {
  return {
    number: access.ticket?.number ?? access.requestedNumber,
    type: access.ticket?.type ?? null,
    title: access.ticket?.title ?? null,
    status: access.status,
    candidates:
      access.status === "pending"
        ? access.candidates.map(({ type, number, title, context }) => ({ type, number, title, context }))
        : undefined,
    parentTicket: access.parentTicket && { type: access.parentTicket.type, number: access.parentTicket.number },
    url: accessUrl(access),
  };
}

// The release a call belongs to; set by the tool as soon as it is known, so
// an Odoo failure after the access check is logged with the release. A write
// sets the Odoo records it created; each gets its own log entry, e.g. a note
// and its attachments.
type CallContext = { accessId: string | null; created: { odooModel: string; odooRecordId: number }[] };

// Logs the call and turns a thrown error into a tool error; the message of a
// TicketAccessError is meant for Claude Code, others go to the server log too.
async function logged(
  tool: string,
  number: string,
  action: (call: CallContext) => Promise<CallToolResult>,
): Promise<CallToolResult> {
  const call: CallContext = { accessId: null, created: [] };
  let answer: CallToolResult;

  try {
    answer = await action(call);
  } catch (error) {
    if (!(error instanceof TicketAccessError)) {
      console.error(error);
    }

    answer = failure(error instanceof Error ? error.message : "The request failed");
  }

  const error = answer.isError ? answer.content.map((part) => (part.type === "text" ? part.text : "")).join(" ") : "";

  const entries = call.created.length > 0 ? call.created : [{}];

  for (const created of entries) {
    await logAccessCall({ accessId: call.accessId, tool, number, ok: !answer.isError, error, ...created });
  }

  return answer;
}

// The active release for a number; with a helpdesk ticket and a task of the
// same number both released, the type decides.
async function resolveAccess(
  number: string,
  type: TicketType | undefined,
): Promise<{ access: TicketAccess; ticket: Ticket } | { refusal: CallToolResult; accessId: string | null }> {
  const matches = (await findActiveAccessesByNumber(number)).filter((access) => !type || access.ticket?.type === type);

  // An active release always has a ticket; the check only satisfies the type.
  if (matches.length === 1 && matches[0].ticket) {
    return { access: matches[0], ticket: matches[0].ticket };
  }

  if (matches.length > 1) {
    return {
      accessId: null,
      refusal: failure(`Two released tickets have the number ${number}: pass type "helpdesk" or "project".`),
    };
  }

  // A refusal is logged with the pending request or the last revoked release
  // of the ticket, so the user sees it there.
  const digits = toTicketDigits(number);
  const accesses = await findAccesses();
  const pending = accesses.find(
    (access) =>
      access.status === "pending" &&
      (toTicketDigits(access.requestedNumber) === digits || access.candidates.some((candidate) => candidate.number === digits)),
  );
  const revoked = accesses
    .filter((access) => access.status === "revoked" && access.ticket?.number === digits && (!type || access.ticket.type === type))
    .sort((first, second) => (second.revokedAt ?? "").localeCompare(first.revokedAt ?? ""))[0];

  return {
    accessId: pending?.id ?? revoked?.id ?? null,
    refusal: failure(
      pending
        ? `The request for ${number} is still pending; ask the user to grant it at ${accessUrl(pending)}.`
        : `No active release for ticket ${number}. Request one with ticket_access_request and ask the user to grant it.`,
    ),
  };
}

// The active release of a project task; a released helpdesk ticket with the
// number gets its own refusal, since subtasks exist below tasks only.
async function resolveTaskAccess(number: string): ReturnType<typeof resolveAccess> {
  const resolved = await resolveAccess(number, "project");

  if ("refusal" in resolved) {
    const [helpdesk] = (await findActiveAccessesByNumber(number)).filter((access) => access.ticket?.type === "helpdesk");

    if (helpdesk) {
      return { accessId: helpdesk.id, refusal: failure(`${number} is a helpdesk ticket; subtasks exist below project tasks only.`) };
    }
  }

  return resolved;
}

const contentSchemas = {
  description: z.string().optional().describe("German Markdown, may be visible to the customer"),
  internalDescription: z.string().optional().describe("German Markdown, for the team only"),
};

const numberSchema = z.string().min(1).describe('Ticket number as written, e.g. "O-8797" or "8797"');
const typeSchema = z
  .enum(TICKET_TYPES)
  .optional()
  .describe('"helpdesk" or "project"; only needed if a helpdesk ticket and a project task share the number');

export function registerTicketAccessTools(server: McpServer): void {
  server.registerTool(
    "ticket_access_request",
    {
      title: "Request ticket access",
      description:
        "Asks the user to release an Odoo ticket (helpdesk ticket or project task) for you. The request shows up " +
        "in the Co-Worker as pending until the user grants it; you cannot grant it yourself. Returns the existing " +
        "release if the ticket already has a pending or active one. Fails if Odoo has no ticket with the number. " +
        "If the answer names the other ticket type than the one you need, request again with type.",
      inputSchema: { number: numberSchema, type: typeSchema },
    },
    ({ number, type }) =>
      logged("ticket_access_request", number, async (call) => {
        const access = await requestAccess(number, type);

        call.accessId = access.id;

        const hint =
          access.status === "active"
            ? "The ticket is already released; use it directly."
            : `Ask the user to grant the request at ${accessUrl(access)}.`;

        return result({ ...present(access), hint });
      }),
  );

  server.registerTool(
    "list_ticket_access",
    {
      title: "List ticket access",
      description: "Lists the Odoo tickets the user has released for you (active releases only).",
      annotations: { readOnlyHint: true },
    },
    () =>
      logged("list_ticket_access", "", async () => result((await findActiveAccesses()).map(present))),
  );

  server.registerTool(
    "ticket_access_read",
    {
      title: "Read ticket",
      description:
        "Reads a released Odoo ticket as Markdown: title, description, internal description, the conversation " +
        "with messages and internal notes (without system messages), the list of attachments and the subtasks.",
      inputSchema: { number: numberSchema, type: typeSchema },
      annotations: { readOnlyHint: true },
    },
    ({ number, type }) =>
      logged("ticket_access_read", number, async (call) => {
        const resolved = await resolveAccess(number, type);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        const [noteIds, subtaskIds, draft] = await Promise.all([
          findCreatedRecordIds("mail.message", ticket.id),
          findCreatedRecordIds("project.task", ticket.id),
          findDraft(access.id),
        ]);
        const markdown = await readTicketMarkdown(ticket, { noteIds, subtaskIds });
        // Not sent yet, so it lives in the Co-Worker only; revised, not rewritten.
        const draftFiles = draft?.attachmentIds.length
          ? `\n\nAttachments of the draft (ids, see Attachments above): ${draft.attachmentIds.join(", ")}`
          : "";
        const draftStage = draft && draft.stageAfterSending !== "unchanged" ? `\n\nStage after sending: ${draft.stageAfterSending}` : "";
        const draftSection = draft ? `\n\n## Open customer message draft (not sent)\n\n${draft.message}${draftFiles}${draftStage}` : "";

        return { content: [{ type: "text", text: markdown + draftSection }] };
      }),
  );

  server.registerTool(
    "ticket_access_comment_rules",
    {
      title: "Get comment rules",
      description: "Returns the rules for internal notes on Odoo tickets. Read them before ticket_access_add_note.",
      annotations: { readOnlyHint: true },
    },
    () =>
      logged("ticket_access_comment_rules", "", async () => ({
        content: [{ type: "text", text: await readFile(COMMENT_RULES_PATH, "utf8") }],
      })),
  );

  server.registerTool(
    "ticket_access_add_note",
    {
      title: "Add internal note",
      description:
        "Posts an internal note on a released Odoo ticket, visible to the team only; followers and the customer " +
        "get no notification. Write the note in German Markdown by the rules of ticket_access_comment_rules; it is " +
        "converted to HTML for Odoo. To attach files, upload each first (ticket_access_prepare_upload, then curl) " +
        "and pass the upload ids; the note then briefly explains what the files are and why they were made. " +
        'The ticket moves to "In Bearbeitung" with at least 10 % completion if it is in an early stage; from ' +
        '"Warten auf Kundeninfo" or "Zur Abnahme" only with resumeWork. Returns the id of the new message, the ids ' +
        "of the attachments and the stage change.",
      inputSchema: {
        number: numberSchema,
        type: typeSchema,
        note: z.string().describe("The note as Markdown"),
        uploadIds: z
          .array(z.string())
          .optional()
          .describe("Ids of files uploaded for this ticket through ticket_access_prepare_upload"),
        resumeWork: z
          .boolean()
          .optional()
          .describe(
            'Moves the ticket back from "Warten auf Kundeninfo" or "Zur Abnahme" to "In Bearbeitung"; only after asking the user',
          ),
      },
    },
    ({ number, type, note, uploadIds = [], resumeWork = false }) =>
      logged("ticket_access_add_note", number, async (call) => {
        const resolved = await resolveAccess(number, type);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        // Checked after the release, so the refusal shows in its log.
        if (!note.trim()) {
          return failure("The note is empty; nothing was posted.");
        }

        // Checked before anything is created in Odoo.
        const files = await findUploadsForAttaching(uploadIds, access.id);
        const posted = await postInternalNote(ticket, note, files);

        call.created.push(
          { odooModel: "mail.message", odooRecordId: posted.messageId },
          ...posted.attachments.map(({ id }) => ({ odooModel: "ir.attachment", odooRecordId: id })),
        );
        // The note is posted; a file left over is removed by a later cleanup.
        await deleteUploads(files.map(({ id }) => id)).catch((error: unknown) => console.error(error));

        const stage = await changeStageLogged(access.id, ticket, () => startWork(ticket, resumeWork));

        return result({
          number: ticket.number,
          type: ticket.type,
          messageId: posted.messageId,
          attachments: posted.attachments.map(({ id, fileName }) => ({ id, fileName })),
          stage: presentStage(stage),
          url: accessUrl(access),
        });
      }),
  );

  server.registerTool(
    "ticket_access_prepare_upload",
    {
      title: "Prepare file upload",
      description:
        "Prepares the upload of one file for a note on a released Odoo ticket. Returns a one-time upload URL, valid " +
        "for 10 minutes, and the curl command to send the file; curl answers the upload id for " +
        `ticket_access_add_note. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}, at most ${MAX_FILE_BYTES / 1024 / 1024} MB; ` +
        "the content must match the extension. An uploaded file waits one hour for its note.",
      inputSchema: { number: numberSchema, type: typeSchema },
    },
    ({ number, type }) =>
      logged("ticket_access_prepare_upload", number, async (call) => {
        const resolved = await resolveAccess(number, type);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        const upload = await prepareUpload(access.id);
        const uploadUrl = appUrl(`/api/ticket-access/uploads/${upload.id}`);

        return result({
          number: ticket.number,
          uploadUrl,
          expiresAt: upload.expiresAt.toISOString(),
          command: `curl -sS -F "file=@<path of the file>" ${uploadUrl}`,
          hint: "Run the command once per file with its path; pass the uploadId of the answer to ticket_access_add_note.",
        });
      }),
  );

  server.registerTool(
    "ticket_access_read_attachment",
    {
      title: "Read attachment",
      description:
        "Reads one attachment of a released Odoo ticket or of its messages by the id from ticket_access_read: " +
        "images (PNG, JPEG, GIF, WebP) as image, text files as text cut at 100 KB, other types (e.g. PDF, XLSX) " +
        "and files over 5 MB as metadata only.",
      inputSchema: {
        number: numberSchema,
        type: typeSchema,
        attachmentId: z.number().int().positive().describe("Id of the attachment as listed by ticket_access_read"),
      },
      annotations: { readOnlyHint: true },
    },
    ({ number, type, attachmentId }) =>
      logged("ticket_access_read_attachment", number, async (call) => {
        const resolved = await resolveAccess(number, type);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        call.accessId = resolved.access.id;

        const { attachment, image, text, hint } = await readAttachment(resolved.ticket, attachmentId);
        const content: CallToolResult["content"] = [{ type: "text", text: JSON.stringify({ ...attachment, hint }, null, 2) }];

        if (image) {
          content.push({ type: "image", data: image.data, mimeType: image.mimeType });
        }

        if (text !== undefined) {
          content.push({ type: "text", text });
        }

        return { content };
      }),
  );

  server.registerTool(
    "ticket_access_message_rules",
    {
      title: "Get customer message rules",
      description: "Returns the rules for drafts of customer messages. Read them before ticket_access_draft_message.",
      annotations: { readOnlyHint: true },
    },
    () =>
      logged("ticket_access_message_rules", "", async () => ({
        content: [{ type: "text", text: await readFile(MESSAGE_RULES_PATH, "utf8") }],
      })),
  );

  server.registerTool(
    "ticket_access_draft_message",
    {
      title: "Draft customer message",
      description:
        "Stores a draft of a message to the customer of a released helpdesk ticket or main project task (not a " +
        "subtask). Nothing is sent: the user checks the recipients, edits and sends the draft in the Co-Worker. A " +
        "ticket has one draft; an open one is overwritten, so read the ticket first and revise the draft shown " +
        "there. Write German Markdown by ticket_access_message_rules: paragraphs, line breaks, lists, bold and " +
        "links only. attachmentIds chooses files of the ticket to send with the message and stageAfterSending the " +
        "stage after sending; both replace the previous choice, also the user's. The ticket moves to " +
        '"In Bearbeitung" with at least 10 % completion, also from "Warten auf Kundeninfo" or "Zur Abnahme".',
      inputSchema: {
        number: numberSchema,
        type: typeSchema,
        message: z.string().describe("The message as Markdown, from the greeting to the closing"),
        attachmentIds: z
          .array(z.number().int().positive())
          .optional()
          .describe("Ids of the ticket's attachments (from ticket_access_read) to send with the message; none if omitted"),
        stageAfterSending: z
          .enum(STAGES_AFTER_SENDING)
          .optional()
          .describe(
            'Stage proposed for after sending, by ticket_access_message_rules: "acceptance" (Zur Abnahme, 90 %), ' +
              '"waiting" (Warten auf Kundeninfo) or "unchanged" (default)',
          ),
      },
    },
    ({ number, type, message, attachmentIds = [], stageAfterSending = "unchanged" }) =>
      logged("ticket_access_draft_message", number, async (call) => {
        const resolved = await resolveAccess(number, type);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        if (access.parentTicket) {
          return failure(`${ticket.number} is a subtask; customer messages are drafted on the main task.`);
        }

        if (attachmentIds.length > 0) {
          requireKnownAttachments(attachmentIds, await readMessageAttachments(ticket));
        }

        if (stageAfterSending !== "unchanged" && !(await readStageOptions(ticket)).includes(stageAfterSending)) {
          return failure(`The ticket has no stage for "${stageAfterSending}"; leave stageAfterSending out.`);
        }

        const { replaced } = await writeDraft(access.id, message, { attachmentIds, stageAfterSending });
        const stage = await changeStageLogged(access.id, ticket, () => startWork(ticket, true));

        return result({
          number: ticket.number,
          replaced,
          attachmentIds,
          stageAfterSending,
          stage: presentStage(stage),
          url: accessUrl(access),
          hint: `${replaced ? "The open draft was replaced. " : ""}Tell the user to check the recipients and send it at the url.`,
        });
      }),
  );

  server.registerTool(
    "ticket_access_subtask_rules",
    {
      title: "Get subtask rules",
      description:
        "Returns the rules for subtasks of Odoo project tasks. Read them before ticket_access_create_subtask or " +
        "ticket_access_update_subtask.",
      annotations: { readOnlyHint: true },
    },
    () =>
      logged("ticket_access_subtask_rules", "", async () => ({
        content: [{ type: "text", text: await readFile(SUBTASK_RULES_PATH, "utf8") }],
      })),
  );

  server.registerTool(
    "ticket_access_create_subtask",
    {
      title: "Create subtask",
      description:
        "Creates a subtask below a released Odoo project task (not below a helpdesk ticket or a subtask) and " +
        "releases it for you at once. Write title, description and internal description in German by the rules of " +
        "ticket_access_subtask_rules; descriptions are Markdown. Nobody is assigned; stage, priority and deadline " +
        "are set by the Co-Worker. Returns the number of the subtask and whether the parent's deadline has passed.",
      inputSchema: {
        number: numberSchema.describe('Number of the parent task, e.g. "O-8797" or "8797"'),
        title: z.string().describe("Short title of the subtask"),
        ...contentSchemas,
      },
    },
    ({ number, title, description, internalDescription }) =>
      logged("ticket_access_create_subtask", number, async (call) => {
        const resolved = await resolveTaskAccess(number);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        if (!title.trim()) {
          return failure("The title is empty; no subtask was created.");
        }

        const created = await createSubtask(ticket, { title, description, internalDescription });

        call.created.push({ odooModel: "project.task", odooRecordId: created.odooId });

        const subtaskAccess = await createSubtaskAccess(access, created.odooId);
        const hint = created.passedParentDeadline
          ? `The deadline of ${ticket.number} (${created.passedParentDeadline} UTC) has passed; tell the user. ` +
            "The subtask is due in a week instead."
          : undefined;

        return result({
          ...present(subtaskAccess),
          parentNumber: ticket.number,
          deadline: `${created.deadline} UTC`,
          hint,
        });
      }),
  );

  server.registerTool(
    "ticket_access_update_subtask",
    {
      title: "Update subtask",
      description:
        "Changes title, description or internal description of a subtask that was created through the Co-Worker; " +
        "other tasks are refused. Read the subtask with ticket_access_read first and pass the revised text, not a " +
        "replacement. Fields left out stay unchanged; descriptions are Markdown.",
      inputSchema: {
        number: numberSchema.describe('Number of the subtask, e.g. "O-8798" or "8798"'),
        title: z.string().optional().describe("New title"),
        ...contentSchemas,
      },
    },
    ({ number, title, description, internalDescription }) =>
      logged("ticket_access_update_subtask", number, async (call) => {
        const resolved = await resolveTaskAccess(number);

        if ("refusal" in resolved) {
          call.accessId = resolved.accessId;

          return resolved.refusal;
        }

        const { access, ticket } = resolved;

        call.accessId = access.id;

        if (!(await findCreatedRecordIds("project.task")).has(ticket.odooId)) {
          return failure(`Task ${ticket.number} was not created through the Co-Worker; it cannot be changed.`);
        }

        if (title !== undefined && !title.trim()) {
          return failure("The title is empty; nothing was changed.");
        }

        if (title === undefined && description === undefined && internalDescription === undefined) {
          return failure("Pass at least one of title, description and internalDescription.");
        }

        await updateTask(ticket, { title, description, internalDescription });
        // Keeps the title in the overview current.
        await storeTicket("project", ticket.odooId);

        return result({ number: ticket.number, updated: true, url: accessUrl(access) });
      }),
  );
}
