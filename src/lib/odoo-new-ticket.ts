// Server only: what Odoo's form fills for a new helpdesk ticket or project
// task, shared by the Ticket Forge transfer and the subtasks of Ticket Access.
import { callOdoo } from "@/lib/odoo-client";
import type { TicketType } from "@/modules/Timesheet/entries";

export const ODOO_MODELS: Record<TicketType, string> = { helpdesk: "helpdesk.ticket", project: "project.task" };

const GROUP_FIELDS: Record<TicketType, string> = { helpdesk: "team_id", project: "project_id" };

// Fields Odoo's form fills when a ticket is created in a team or project.
const DEFAULT_FIELDS: Record<TicketType, string[]> = {
  helpdesk: ["team_id", "project_id", "partner_id", "sale_line_id", "user_id", "company_id", "priority"],
  project: ["project_id", "partner_id", "sale_line_id", "user_ids", "company_id", "priority", "stage_id"],
};

// The values Odoo's form sets for a new ticket in the team or project.
export async function getNewTicketValues(type: TicketType, groupOdooId: number): Promise<Record<string, unknown>> {
  const groupField = GROUP_FIELDS[type];
  const context = { [`default_${groupField}`]: groupOdooId };
  const defaults = await callOdoo<Record<string, unknown>>(ODOO_MODELS[type], "default_get", {
    fields: DEFAULT_FIELDS[type],
    context,
  });
  const values = { ...defaults, [groupField]: groupOdooId };
  const { value } = await callOdoo<{ value: Record<string, unknown> }>(ODOO_MODELS[type], "onchange", {
    values,
    field_names: [groupField],
    fields_spec: Object.fromEntries(DEFAULT_FIELDS[type].map((field) => [field, {}])),
    context,
  });

  return { ...values, ...value };
}

// Odoo may compute the sale order line only in the form; if it stayed empty and
// the project has one, it is taken from the project.
export async function completeSaleLine(type: TicketType, odooId: number): Promise<void> {
  const [record] = await callOdoo<{ sale_line_id: [number, string] | false; project_id: [number, string] | false }[]>(
    ODOO_MODELS[type],
    "read",
    { ids: [odooId], fields: ["sale_line_id", "project_id"] },
  );

  if (!record || record.sale_line_id || !record.project_id) {
    return;
  }

  const [project] = await callOdoo<{ sale_line_id: [number, string] | false }[]>("project.project", "read", {
    ids: [record.project_id[0]],
    fields: ["sale_line_id"],
  });

  if (project?.sale_line_id) {
    await callOdoo(ODOO_MODELS[type], "write", { ids: [odooId], vals: { sale_line_id: project.sale_line_id[0] } });
  }
}
