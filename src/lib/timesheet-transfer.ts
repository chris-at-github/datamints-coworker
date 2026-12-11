import { callOdoo } from "@/lib/odoo-client";
import { parseTime } from "@/lib/time";
import { writeAttendance } from "@/lib/timesheet-attendance";
import { findEntryForTransfer, saveTransfer } from "@/lib/timesheet-repository";
import type { AttendanceResult } from "@/modules/Timesheet/attendance";
import {
  getBookingTextField,
  getTransferBlocker,
  getTransferValues,
  type TransferResponse,
  type TransferResult,
} from "@/modules/Timesheet/entries";

const TIMESHEET_MODEL = "account.analytic.line";

// Creates the timesheet line in Odoo or updates the one of an earlier transfer.
async function transferEntry(id: string): Promise<TransferResult & { date?: string }> {
  const result = await findEntryForTransfer(id);

  if (!result) {
    return { id, outcome: "skipped", message: "Entry not found", entry: null };
  }

  const { entry, date, ticket } = result;
  const blocker = getTransferBlocker(entry);

  if (blocker || !ticket) {
    return { id, outcome: "skipped", message: blocker ?? "No ticket", entry };
  }

  try {
    if (!ticket.allowsTimesheets || ticket.projectOdooId === null) {
      throw new Error(`Ticket ${ticket.number} does not allow timesheets in Odoo`);
    }

    const isHelpdesk = ticket.type === "helpdesk";
    // The other reference is cleared, so a changed ticket type moves the line.
    const values = {
      date,
      name: entry[getBookingTextField(entry)].trim(),
      unit_amount: (parseTime(entry.duration) ?? 0) / 60,
      project_id: ticket.projectOdooId,
      task_id: isHelpdesk ? false : ticket.odooId,
      helpdesk_ticket_id: isHelpdesk ? ticket.odooId : false,
      // Custom field of the Odoo instance; false clears it.
      internal_comment: entry.bookingTextInternal.trim() || false,
    };

    let odooTimesheetId = entry.odooTimesheetId;

    if (odooTimesheetId === null) {
      [odooTimesheetId] = await callOdoo<number[]>(TIMESHEET_MODEL, "create", { vals_list: [values] });
    } else {
      await callOdoo<boolean>(TIMESHEET_MODEL, "write", { ids: [odooTimesheetId], vals: values });
    }

    const saved = await saveTransfer(id, {
      odooTimesheetId,
      transferredValues: getTransferValues(entry, date),
      transferError: "",
    });

    return { id, outcome: "transferred", message: "", entry: saved, date };
  } catch (error) {
    console.error(error);

    const message = error instanceof Error ? error.message : "Transfer failed";

    return { id, outcome: "failed", message, entry: await saveTransfer(id, { transferError: message }) };
  }
}

// One after another, so the lines are created in the order of the ids; then
// the attendance of every day with a transferred entry is written.
export async function transferEntries(ids: string[]): Promise<TransferResponse> {
  const results: TransferResult[] = [];
  const dates = new Set<string>();

  for (const id of ids) {
    const { date, ...result } = await transferEntry(id);

    if (date) {
      dates.add(date);
    }

    results.push(result);
  }

  const attendances: AttendanceResult[] = [];

  for (const date of dates) {
    attendances.push(await writeAttendance(date));
  }

  return { results, attendances };
}
