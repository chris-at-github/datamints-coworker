// Shared by server and browser: the shape of a Ticket Access release in the API and the pages.
import type { TicketRow } from "@/modules/TicketPicker/tickets";
import type { Ticket, TicketType } from "@/modules/Timesheet/entries";

// Short type before a ticket number, e.g. "HD 5218".
export const TYPE_ABBREVIATIONS: Record<TicketType, string> = { helpdesk: "HD", project: "PR" };

export type AccessStatus = "pending" | "active" | "revoked";

export const ACCESS_STATUS_LABELS: Record<AccessStatus, string> = {
  pending: "Pending",
  active: "Active",
  revoked: "Revoked",
};

// A matching ticket of a pending request; the user picks one on granting.
export type AccessCandidate = Omit<TicketRow, "ticket">;

export type TicketAccess = {
  id: string;
  status: AccessStatus;
  // The number as Claude Code requested it, e.g. "O-8793".
  requestedNumber: string;
  // Filled while pending, empty afterwards.
  candidates: AccessCandidate[];
  // Null while pending.
  ticket: Ticket | null;
  // The parent task in Odoo, for a released subtask.
  parentTicket: Ticket | null;
  // The release of the parent ticket, for subtasks created through the tools.
  parent: { id: string; ticket: Ticket | null } | null;
  // ISO strings, so the values pass from server components to client components unchanged.
  requestedAt: string;
  grantedAt: string | null;
  revokedAt: string | null;
  lastActivityAt: string | null;
  // When Claude Code last wrote the open customer message draft; null without one.
  draftedAt: string | null;
};

export type AccessLogEntry = {
  id: string;
  tool: string;
  number: string;
  ok: boolean;
  error: string;
  // What the entry changed, e.g. "Neu → In Bearbeitung, 0 → 10 %".
  detail: string;
  odooModel: string;
  odooRecordId: number | null;
  createdAt: string;
};

// Strips a prefix like "O-" or "#": "O-8793" and "8793" both give "8793";
// null if no number remains.
export function toTicketDigits(number: string): string | null {
  const match = /^\D*(\d+)$/.exec(number.trim());

  return match ? match[1] : null;
}

// A request waiting for the user, as the sidebar reads it for notifications.
export type PendingRequest = {
  id: string;
  number: string;
  // One per matching ticket; several if the number is ambiguous.
  titles: string[];
};

// The text of a request's notification, e.g. "7052: CP Test" or
// "7052: CP Test / Other title (2 matching tickets)".
export function formatPendingRequest({ number, titles }: PendingRequest): string {
  if (titles.length === 0) {
    return number;
  }

  const suffix = titles.length > 1 ? ` (${titles.length} matching tickets)` : "";

  return `${number}: ${titles.join(" / ")}${suffix}`;
}

// The open customer message draft of a release.
export type MessageDraft = {
  // Markdown, see message.ts for the allowed format.
  message: string;
  // Ids of the ticket's attachments sent with the message.
  attachmentIds: number[];
  stageAfterSending: StageAfterSending;
  draftedAt: string;
  updatedAt: string;
};

// An attachment of the ticket that can be sent with a customer message.
export type MessageAttachment = {
  id: number;
  name: string;
  // In bytes.
  size: number;
  // ISO string; tells files with the same name apart.
  createdAt: string;
  // Downloads the file from Odoo with the user's Odoo login in the browser;
  // empty without ODOO_URL.
  url: string;
};

// Above this sum of the chosen attachments a warning is shown, since mail
// servers may refuse large emails; sending stays possible.
export const ATTACHMENT_WARNING_BYTES = 3 * 1024 * 1024;

// "60 KB", "3.2 MB"; shared by the Markdown for Claude Code and the pages.
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// A draft waiting for the user, as the sidebar reads it for notifications;
// a new draftedAt means Claude Code wrote it again.
export type OpenDraft = {
  accessId: string;
  number: string;
  title: string;
  draftedAt: string;
};

export const formatOpenDraft = ({ number, title }: OpenDraft) => `Draft: ${number} ${title}`;

// Who gets a customer message as Odoo determines it when sending.
export type MessageRecipient = {
  partnerId: number;
  name: string;
  // Empty if the partner has no email address.
  email: string;
  // "inbox": an internal user who reads notifications in Odoo instead of email.
  delivery: "email" | "inbox";
};

// The log entry of a customer message the user sent in the Co-Worker; not an
// MCP tool, but kept in the same log.
export const MESSAGE_SENT_TOOL = "Message sent";

// The log entry of a stage change by the Co-Worker, e.g. when Claude Code
// starts working on a ticket.
export const STAGE_CHANGED_TOOL = "Stage changed";

// The log entries of granting and revoking a release in the Co-Worker; they
// are no communication with Claude Code.
export const RELEASE_GRANTED_TOOL = "Release granted";
export const RELEASE_REVOKED_TOOL = "Release revoked";

// Where a ticket goes after its customer message is sent: the known stages,
// which Claude Code can propose, or "stage-<id>" for a stage of a team or
// project without the known ones, chosen by the user.
export const STAGES_AFTER_SENDING = ["unchanged", "acceptance", "waiting"] as const;

export type KnownStageAfterSending = (typeof STAGES_AFTER_SENDING)[number];

export type StageAfterSending = KnownStageAfterSending | `stage-${number}`;

// A stage the ticket can go to after sending, besides "unchanged".
export type StageOption = { value: StageAfterSending; label: string };

// The Odoo id of a free stage, e.g. 1234 of "stage-1234"; null otherwise.
export function freeStageId(stage: StageAfterSending): number | null {
  const match = /^stage-([1-9]\d*)$/.exec(stage);

  return match ? Number(match[1]) : null;
}

// The stage names in Odoo; matched ignoring case and emojis.
export const STAGE_NAMES = {
  inProgress: "In Bearbeitung",
  acceptance: "Zur Abnahme",
  waiting: "Warten auf Kundeninfo",
} as const;

export const STAGE_AFTER_SENDING_LABELS: Record<KnownStageAfterSending, string> = {
  unchanged: "Unchanged",
  acceptance: `${STAGE_NAMES.acceptance} (90 %)`,
  waiting: STAGE_NAMES.waiting,
};

export const isStageAfterSending = (value: unknown): value is StageAfterSending =>
  STAGES_AFTER_SENDING.includes(value as KnownStageAfterSending) ||
  (typeof value === "string" && freeStageId(value as StageAfterSending) !== null);
