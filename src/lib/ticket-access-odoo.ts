// Server only: reads a released ticket from Odoo as Markdown for Claude Code
// and writes its internal notes, subtasks and editable fields.
import { readAttachmentUrlTemplate, readTicketUrlTemplates } from "@/lib/odoo";
import { callOdoo, getOdooTimeZone, getOdooUid } from "@/lib/odoo-client";
import { fromOdooDatetime, getTimeZoneOffset, toOdooDatetime } from "@/lib/odoo-datetime";
import { findFormattingLoss, markdownToOdooHtml, odooHtmlToMarkdown } from "@/lib/odoo-html";
import { completeSaleLine, getNewTicketValues, ODOO_MODELS } from "@/lib/odoo-new-ticket";
import { getFileType, MAX_FILE_BYTES } from "@/lib/ticket-access-files";
import { TicketAccessError } from "@/lib/ticket-access-repository";
import { EDITABLE_FIELDS, type EditableField, type FieldValues } from "@/lib/ticket-access-revisions";
import { formatFileSize, type MessageAttachment, type MessageRecipient } from "@/modules/TicketAccess/access";
import { messageToHtml } from "@/modules/TicketAccess/message";
import type { Ticket, TicketType } from "@/modules/Timesheet/entries";

// Odoo answers many2one fields as [id, display name], or false if empty.
type Many2One = [number, string] | false;
// Odoo answers an empty html field as false.
type Html = string | false;

type OdooRecord = {
  id: number;
  name: string;
  description: Html;
  internal_description: Html;
  stage_id: Many2One;
  team_id?: Many2One;
  project_id?: Many2One;
  parent_id?: Many2One;
};

type OdooMessage = {
  id: number;
  date: string;
  author_id: Many2One;
  email_from: string | false;
  body: Html;
  subtype_id: Many2One;
  is_internal: boolean;
  attachment_ids: number[];
};

type OdooAttachment = { id: number; name: string; mimetype: string | false; file_size: number; create_date: string };

const TYPE_LABELS: Record<TicketType, string> = { helpdesk: "Helpdesk ticket", project: "Project task" };

const RECORD_FIELDS: Record<TicketType, string[]> = {
  helpdesk: ["name", "description", "internal_description", "stage_id", "team_id"],
  project: ["name", "description", "internal_description", "stage_id", "project_id", "parent_id"],
};

const name = (field: Many2One | undefined) => (field ? field[1] : "");

// Marks messages and subtasks created through Ticket Access in the read output.
const OWN_MARKER = "created through Co-Worker";

// Subtypes hidden from customers, e.g. "Note"; asked once per server process.
let internalSubtypesPromise: Promise<Set<number>> | null = null;

function getInternalSubtypes(): Promise<Set<number>> {
  internalSubtypesPromise ??= callOdoo<{ id: number }[]>("mail.message.subtype", "search_read", {
    domain: [["internal", "=", true]],
    fields: ["id"],
  })
    .then((subtypes) => new Set(subtypes.map((subtype) => subtype.id)))
    .catch((error: unknown) => {
      internalSubtypesPromise = null;
      throw error;
    });

  return internalSubtypesPromise;
}

// Odoo dates are "YYYY-MM-DD HH:MM:SS" in UTC.
const formatOdooDate = (date: string) => `${date.slice(0, 16)} UTC`;

// Comments and emails, oldest first; system messages (stage changes,
// assignments) are left out, since they carry no content.
async function readMessages(model: string, id: number): Promise<OdooMessage[]> {
  return callOdoo<OdooMessage[]>("mail.message", "search_read", {
    domain: [
      ["model", "=", model],
      ["res_id", "=", id],
      ["message_type", "in", ["comment", "email"]],
    ],
    fields: ["date", "author_id", "email_from", "body", "subtype_id", "is_internal", "attachment_ids"],
    order: "date asc, id asc",
  });
}

// Attachments of the record, including those of its messages.
async function readAttachments(model: string, id: number): Promise<OdooAttachment[]> {
  return callOdoo<OdooAttachment[]>("ir.attachment", "search_read", {
    domain: [
      ["res_model", "=", model],
      ["res_id", "=", id],
    ],
    fields: ["name", "mimetype", "file_size", "create_date"],
    order: "id asc",
  });
}

async function readSubtasks(id: number): Promise<{ id: number; name: string; stage_id: Many2One }[]> {
  return callOdoo("project.task", "search_read", {
    domain: [["parent_id", "=", id]],
    fields: ["name", "stage_id"],
    order: "id asc",
  });
}

function section(heading: string, body: string): string {
  return `## ${heading}\n\n${body || "_Empty_"}`;
}

// A description section; formatting an update would lose is named below the
// heading, so Claude Code can tell the user before changing the field.
function descriptionSection(heading: string, html: Html): string {
  const losses = findFormattingLoss(html);
  const warning = losses.length > 0 ? `_An update of this field loses: ${losses.join(", ")}._\n\n` : "";

  return section(heading, warning + odooHtmlToMarkdown(html));
}

// The ticket with description, internal description, subtasks, attachments
// and the conversation as one Markdown document, and the raw values of the
// editable fields. Every message shows its Odoo id; the notes posted through
// Ticket Access are marked.
export async function readTicketMarkdown(
  ticket: Ticket,
  own: { noteIds: ReadonlySet<number>; subtaskIds: ReadonlySet<number> } = { noteIds: new Set(), subtaskIds: new Set() },
): Promise<{ markdown: string; fields: FieldValues }> {
  const model = ODOO_MODELS[ticket.type];
  const [[record], messages, attachments, subtasks, internalSubtypes] = await Promise.all([
    callOdoo<OdooRecord[]>(model, "read", { ids: [ticket.odooId], fields: RECORD_FIELDS[ticket.type] }),
    readMessages(model, ticket.odooId),
    readAttachments(model, ticket.odooId),
    ticket.type === "project" ? readSubtasks(ticket.odooId) : Promise.resolve([]),
    getInternalSubtypes(),
  ]);

  if (!record) {
    throw new Error(`Ticket ${ticket.number} is no longer available in Odoo.`);
  }

  const urlTemplate = readTicketUrlTemplates()[ticket.type];
  const facts = [
    `- Type: ${TYPE_LABELS[ticket.type]}`,
    `- Stage: ${name(record.stage_id) || "–"}`,
    ticket.type === "helpdesk" ? `- Team: ${name(record.team_id) || "–"}` : `- Project: ${name(record.project_id) || "–"}`,
    record.parent_id ? `- Parent task: ${record.parent_id[0]} ${record.parent_id[1]}` : "",
    urlTemplate ? `- Odoo: ${urlTemplate.replaceAll("{id}", String(record.id))}` : "",
  ].filter(Boolean);

  const attachmentNames = new Map(attachments.map((attachment) => [attachment.id, attachment.name]));
  const conversation = messages.map((message) => {
    const isInternal = message.is_internal || (message.subtype_id !== false && internalSubtypes.has(message.subtype_id[0]));
    const author = name(message.author_id) || message.email_from || "Unknown";
    const files = message.attachment_ids.map((id) => attachmentNames.get(id) ?? `#${id}`);

    return [
      [
        `### ${formatOdooDate(message.date)} · ${author} · ${isInternal ? "Internal note" : "Message"} · id ${message.id}`,
        own.noteIds.has(message.id) ? ` · ${OWN_MARKER}` : "",
      ].join(""),
      odooHtmlToMarkdown(message.body) || "_No text_",
      files.length > 0 ? `Attachments: ${files.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  });

  const parts = [
    `# ${ticket.number} ${record.name}`,
    facts.join("\n"),
    descriptionSection("Description", record.description),
    descriptionSection("Internal description", record.internal_description),
    ticket.type === "project"
      ? section(
          "Subtasks",
          subtasks
            .map((task) => {
              const marker = own.subtaskIds.has(task.id) ? ` · ${OWN_MARKER}` : "";

              return `- ${task.id} ${task.name} (${name(task.stage_id) || "–"})${marker}`;
            })
            .join("\n"),
        )
      : "",
    section(
      "Attachments",
      attachments
        .map((file) => `- ${file.name} (${file.mimetype || "unknown type"}, ${formatFileSize(file.file_size)}, id ${file.id})`)
        .join("\n"),
    ),
    section("Conversation", conversation.join("\n\n")),
  ];

  return {
    markdown: parts.filter(Boolean).join("\n\n"),
    fields: { title: record.name, description: record.description || "", internalDescription: record.internal_description || "" },
  };
}

export type NoteFile = { fileName: string; mimeType: string; bytes: Buffer };

export type PostedNote = { messageId: number; attachments: { id: number; fileName: string }[] };

// Posts Markdown as an internal note (note subtype): followers and customers
// get no notification. Files become attachments of the ticket first and the
// note lists them; if posting fails, they are removed again.
export async function postInternalNote(ticket: Ticket, markdown: string, files: NoteFile[] = []): Promise<PostedNote> {
  const model = ODOO_MODELS[ticket.type];
  const attachmentIds =
    files.length > 0
      ? await callOdoo<number[]>("ir.attachment", "create", {
          vals_list: files.map(({ fileName, mimeType, bytes }) => ({
            name: fileName,
            mimetype: mimeType,
            datas: bytes.toString("base64"),
            res_model: model,
            res_id: ticket.odooId,
          })),
        })
      : [];

  let posted: number | number[];

  try {
    posted = await callOdoo<number | number[]>(model, "message_post", {
      ids: [ticket.odooId],
      body: markdownToOdooHtml(markdown),
      // Without it Odoo escapes the body and shows the HTML as text.
      body_is_html: true,
      message_type: "comment",
      subtype_xmlid: "mail.mt_note",
      attachment_ids: attachmentIds,
    });
  } catch (error) {
    if (attachmentIds.length > 0) {
      await callOdoo("ir.attachment", "unlink", { ids: attachmentIds }).catch((cleanupError: unknown) => console.error(cleanupError));
    }

    throw error;
  }

  const messageId = Array.isArray(posted) ? posted[0] : posted;

  if (typeof messageId !== "number") {
    throw new Error(`Odoo posted the note on ${ticket.number} but answered no message id.`);
  }

  return { messageId, attachments: attachmentIds.map((id, index) => ({ id, fileName: files[index].fileName })) };
}

// Image types Claude Code can look at.
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
const TEXT_LIMIT_BYTES = 100 * 1024;

export type AttachmentContent = {
  attachment: { id: number; name: string; mimeType: string; size: number };
  image?: { data: string; mimeType: string };
  text?: string;
  // Why there is no content or why the text is cut.
  hint?: string;
};

const isText = (name: string, mimeType: string) =>
  getFileType(name)?.kind === "text" || mimeType.startsWith("text/") || mimeType === "application/json";

// One attachment of the ticket or its messages: images as Base64, text files
// cut at 100 KB, other types and files over 5 MB as metadata only.
export async function readAttachment(ticket: Ticket, attachmentId: number): Promise<AttachmentContent> {
  const [found] = await callOdoo<(OdooAttachment & { type: string })[]>("ir.attachment", "search_read", {
    domain: [
      ["id", "=", attachmentId],
      ["res_model", "=", ODOO_MODELS[ticket.type]],
      ["res_id", "=", ticket.odooId],
    ],
    fields: ["name", "mimetype", "file_size", "type"],
  });

  if (!found) {
    throw new TicketAccessError(`Ticket ${ticket.number} has no attachment ${attachmentId}; see the attachments of ticket_access_read.`);
  }

  const mimeType = found.mimetype || "application/octet-stream";
  const attachment = { id: found.id, name: found.name, mimeType, size: found.file_size };
  const kind = IMAGE_TYPES.has(mimeType) ? "image" : isText(found.name, mimeType) ? "text" : null;

  if (found.type !== "binary" || !kind) {
    return { attachment, hint: "Only images and text files are returned with their content." };
  }

  if (found.file_size > MAX_FILE_BYTES) {
    return { attachment, hint: `The file is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB; only its metadata is returned.` };
  }

  const [{ datas }] = await callOdoo<{ datas: string | false }[]>("ir.attachment", "read", { ids: [found.id], fields: ["datas"] });
  const data = datas || "";

  if (kind === "image") {
    return { attachment, image: { data, mimeType } };
  }

  const bytes = Buffer.from(data, "base64");
  const isCut = bytes.length > TEXT_LIMIT_BYTES;

  return {
    attachment,
    // A character cut in half at the limit turns into a replacement character.
    text: bytes.subarray(0, TEXT_LIMIT_BYTES).toString("utf8"),
    hint: isCut ? `The text is cut after ${TEXT_LIMIT_BYTES / 1024} KB of ${formatFileSize(bytes.length)}.` : undefined,
  };
}

export type TicketContent = {
  title?: string;
  // Markdown; converted to Odoo's HTML.
  description?: string;
  internalDescription?: string;
};

// The Odoo values of the given fields; an empty description clears it.
function toTaskValues({ title, description, internalDescription }: TicketContent): Record<string, unknown> {
  return {
    ...(title !== undefined ? { name: title.trim() } : {}),
    ...(description !== undefined ? { description: markdownToOdooHtml(description) } : {}),
    ...(internalDescription !== undefined ? { internal_description: markdownToOdooHtml(internalDescription) } : {}),
  };
}

// The end of the day (23:59:59) a number of calendar days from now in the
// time zone of the Odoo user.
async function endOfDayFromNow(days: number): Promise<Date> {
  const timeZone = await getOdooTimeZone();
  const now = new Date();
  const local = new Date(now.getTime() + getTimeZoneOffset(now, timeZone));
  const target = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, 23, 59, 59);

  return new Date(target - getTimeZoneOffset(new Date(target), timeZone));
}

type ParentTask = {
  id: number;
  project_id: Many2One;
  parent_id: Many2One;
  priority: string;
  date_deadline: string | false;
};

export type CreatedSubtask = {
  odooId: number;
  // Odoo datetime in UTC.
  deadline: string;
  // The parent's deadline if it has passed; the subtask got a new one.
  passedParentDeadline: string | null;
};

const DEADLINE_DAYS = 7;

// Creates a subtask below a project task: the project defaults as Odoo's form
// sets them, no assignees, the first stage of the project, the parent's
// priority, its deadline if it lies ahead (otherwise a week from today) and
// shown in the project's views.
export async function createSubtask(parent: Ticket, content: TicketContent): Promise<CreatedSubtask> {
  const [task] = await callOdoo<ParentTask[]>("project.task", "read", {
    ids: [parent.odooId],
    fields: ["project_id", "parent_id", "priority", "date_deadline"],
  });

  if (!task) {
    throw new Error(`Task ${parent.number} is no longer available in Odoo.`);
  }

  if (task.parent_id) {
    throw new TicketAccessError(`Task ${parent.number} is itself a subtask; subtasks go one level deep only.`);
  }

  if (!task.project_id) {
    throw new TicketAccessError(`Task ${parent.number} belongs to no project, so it cannot get subtasks.`);
  }

  const projectId = task.project_id[0];
  const [defaults, [firstStage]] = await Promise.all([
    getNewTicketValues("project", projectId),
    callOdoo<{ id: number }[]>("project.task.type", "search_read", {
      domain: [["project_ids", "in", [projectId]]],
      fields: ["id"],
      order: "sequence asc, id asc",
      limit: 1,
    }),
  ]);
  const parentDeadline = task.date_deadline || null;
  const isAhead = parentDeadline !== null && fromOdooDatetime(parentDeadline) > new Date();
  const deadline = isAhead ? parentDeadline : toOdooDatetime(await endOfDayFromNow(DEADLINE_DAYS));

  const [odooId] = await callOdoo<number[]>("project.task", "create", {
    vals_list: [
      {
        ...defaults,
        ...toTaskValues(content),
        parent_id: parent.odooId,
        user_ids: [],
        ...(firstStage ? { stage_id: firstStage.id } : {}),
        priority: task.priority,
        date_deadline: deadline,
      },
    ],
  });

  // Odoo computes the flag from parent_id while creating and drops a value
  // passed with it, so it is set afterwards.
  await callOdoo("project.task", "write", { ids: [odooId], vals: { display_in_project: true } });
  await completeSaleLine("project", odooId);

  return { odooId, deadline, passedParentDeadline: parentDeadline !== null && !isAhead ? parentDeadline : null };
}

const ODOO_FIELDS: Record<EditableField, string> = {
  title: "name",
  description: "description",
  internalDescription: "internal_description",
};

// Title, description and internal description of a helpdesk ticket or task
// as Odoo stores them, the descriptions as HTML.
export async function readEditableFields(ticket: Ticket): Promise<FieldValues> {
  const [record] = await callOdoo<Pick<OdooRecord, "name" | "description" | "internal_description">[]>(
    ODOO_MODELS[ticket.type],
    "read",
    { ids: [ticket.odooId], fields: Object.values(ODOO_FIELDS) },
  );

  if (!record) {
    throw new Error(`Ticket ${ticket.number} is no longer available in Odoo.`);
  }

  return { title: record.name, description: record.description || "", internalDescription: record.internal_description || "" };
}

// Writes raw Odoo values (HTML for the descriptions), e.g. to restore a
// revision; fields left out stay as they are.
export async function writeEditableFields(ticket: Ticket, values: Partial<FieldValues>): Promise<void> {
  const vals = Object.fromEntries(
    EDITABLE_FIELDS.flatMap((field) => (values[field] === undefined ? [] : [[ODOO_FIELDS[field], values[field] || false]])),
  );

  await callOdoo(ODOO_MODELS[ticket.type], "write", { ids: [ticket.odooId], vals });
}

// Changes title, description or internal description of a helpdesk ticket or
// task from Markdown; fields left out stay as they are.
export async function updateTicket(ticket: Ticket, content: TicketContent): Promise<void> {
  await callOdoo(ODOO_MODELS[ticket.type], "write", { ids: [ticket.odooId], vals: toTaskValues(content) });
}

// The subtype of messages to the customer ("Discussions"); its name is
// translated, so it is found by its XML id. Asked once per server process.
let commentSubtypePromise: Promise<number> | null = null;

function getCommentSubtype(): Promise<number> {
  commentSubtypePromise ??= callOdoo<{ res_id: number }[]>("ir.model.data", "search_read", {
    domain: [
      ["module", "=", "mail"],
      ["name", "=", "mt_comment"],
    ],
    fields: ["res_id"],
  })
    .then(([data]) => {
      if (!data) {
        throw new Error("Odoo has no subtype mail.mt_comment.");
      }

      return data.res_id;
    })
    .catch((error: unknown) => {
      commentSubtypePromise = null;
      throw error;
    });

  return commentSubtypePromise;
}

// The recipients of a customer message as Odoo determines them: the
// followers subscribed to "Discussions" without the author (the API user).
// Internal users get an email or an inbox notification by their setting;
// portal users and partners without a user get an email.
export async function readMessageRecipients(ticket: Ticket): Promise<MessageRecipient[]> {
  const [followers, subtypeId, uid] = await Promise.all([
    callOdoo<{ partner_id: Many2One; subtype_ids: number[] }[]>("mail.followers", "search_read", {
      domain: [
        ["res_model", "=", ODOO_MODELS[ticket.type]],
        ["res_id", "=", ticket.odooId],
      ],
      fields: ["partner_id", "subtype_ids"],
    }),
    getCommentSubtype(),
    getOdooUid(),
  ]);
  const [author] = await callOdoo<{ partner_id: Many2One }[]>("res.users", "read", { ids: [uid], fields: ["partner_id"] });
  const authorId = author?.partner_id ? author.partner_id[0] : null;
  const partnerIds = followers.flatMap(({ partner_id, subtype_ids }) =>
    partner_id && subtype_ids.includes(subtypeId) && partner_id[0] !== authorId ? [partner_id[0]] : [],
  );

  if (partnerIds.length === 0) {
    return [];
  }

  const partners = await callOdoo<{ id: number; name: string; email: string | false; user_ids: number[] }[]>("res.partner", "read", {
    ids: partnerIds,
    fields: ["name", "email", "user_ids"],
  });
  const userIds = partners.flatMap((partner) => partner.user_ids);
  const inboxUsers = new Set(
    userIds.length > 0
      ? (
          await callOdoo<{ id: number; notification_type: string; share: boolean }[]>("res.users", "read", {
            ids: userIds,
            fields: ["notification_type", "share"],
          })
        )
          .filter((user) => !user.share && user.notification_type === "inbox")
          .map((user) => user.id)
      : [],
  );

  return partners
    .map((partner) => ({
      partnerId: partner.id,
      name: partner.name,
      email: partner.email || "",
      delivery: partner.user_ids.some((id) => inboxUsers.has(id)) ? ("inbox" as const) : ("email" as const),
    }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

// The attachments of the ticket and its messages that can be sent with a
// customer message, oldest first.
export async function readMessageAttachments(ticket: Ticket): Promise<MessageAttachment[]> {
  const urlTemplate = readAttachmentUrlTemplate();
  const attachments = await readAttachments(ODOO_MODELS[ticket.type], ticket.odooId);

  return attachments.map((attachment) => ({
    id: attachment.id,
    name: attachment.name,
    size: attachment.file_size,
    createdAt: `${attachment.create_date.replace(" ", "T")}Z`,
    url: urlTemplate?.replaceAll("{id}", String(attachment.id)) ?? "",
  }));
}

// Posts the draft as a message to the customer: Odoo emails it to the
// followers and shows it in the conversation. The attachments of the ticket
// are linked to the message, not copied, and go out with the email. Returns
// the message id.
export async function sendCustomerMessage(ticket: Ticket, markdown: string, attachmentIds: number[] = []): Promise<number> {
  const posted = await callOdoo<number | number[]>(ODOO_MODELS[ticket.type], "message_post", {
    ids: [ticket.odooId],
    body: messageToHtml(markdown),
    body_is_html: true,
    message_type: "comment",
    subtype_xmlid: "mail.mt_comment",
    attachment_ids: attachmentIds,
  });
  const messageId = Array.isArray(posted) ? posted[0] : posted;

  if (typeof messageId !== "number") {
    throw new Error(`Odoo sent the message on ${ticket.number} but answered no message id.`);
  }

  return messageId;
}
