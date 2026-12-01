// Shared by server and browser: the shape of a Ticket Access release in the API and the pages.
import type { TicketRow } from "@/modules/TicketPicker/tickets";
import type { Ticket } from "@/modules/Timesheet/entries";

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

// A request waiting for the user, as the sidebar polls it for notifications.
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
  draftedAt: string;
  updatedAt: string;
};

// A draft waiting for the user, as the sidebar polls it for notifications;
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
