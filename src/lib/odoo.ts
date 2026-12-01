import type { TicketType } from "@/modules/Timesheet/entries";

// URL templates with an "{id}" placeholder: per ticket type for tickets, and
// "<type>-group" for helpdesk teams and projects; a missing key has no link.
export type TicketUrlTemplates = Partial<Record<TicketType | `${TicketType}-group`, string>>;

// Server only: the variables are not prefixed with NEXT_PUBLIC_, so the browser
// gets them as props and a changed .env needs no rebuild.
export function readTicketUrlTemplates(): TicketUrlTemplates {
  return {
    helpdesk: process.env.ODOO_HELPDESK_TICKET_URL || undefined,
    project: process.env.ODOO_PROJECT_TASK_URL || undefined,
    "helpdesk-group": process.env.ODOO_HELPDESK_TEAM_URL || undefined,
    "project-group": process.env.ODOO_PROJECT_URL || undefined,
  };
}

// Server only: a link that opens a message at its record in Odoo, with an
// "{id}" placeholder; undefined without ODOO_URL.
export function readMessageUrlTemplate(): string | undefined {
  const url = process.env.ODOO_URL?.replace(/\/+$/, "");

  return url ? `${url}/mail/message/{id}` : undefined;
}

// Server only: the download of an attachment in Odoo, with an "{id}"
// placeholder; undefined without ODOO_URL.
export function readAttachmentUrlTemplate(): string | undefined {
  const url = process.env.ODOO_URL?.replace(/\/+$/, "");

  return url ? `${url}/web/content/{id}?download=true` : undefined;
}
