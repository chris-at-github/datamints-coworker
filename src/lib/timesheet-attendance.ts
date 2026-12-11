import { callOdoo, getOdooTimeZone, getOdooUid } from "@/lib/odoo-client";
import { fromLocalTime, toOdooDatetime } from "@/lib/odoo-datetime";
import { formatDuration } from "@/lib/time";
import { findTransferredTimes } from "@/lib/timesheet-repository";
import { type AttendanceResult, formatAttendanceBlocks, getAttendanceBlocks } from "@/modules/Timesheet/attendance";

const ATTENDANCE_MODEL = "hr.attendance";

const MINUTES_PER_DAY = 24 * 60;

// Up to a minute of difference to Odoo's worked hours counts as a match.
const WORKED_TOLERANCE_HOURS = 1 / 60;

let employeeIdPromise: Promise<number> | null = null;

// The employee of the API key's user, asked once per server process.
function getEmployeeId(): Promise<number> {
  employeeIdPromise ??= (async () => {
    const uid = await getOdooUid();
    const [employee] = await callOdoo<{ id: number }[]>("hr.employee", "search_read", {
      domain: [["user_id", "=", uid]],
      fields: ["id"],
      limit: 1,
    });

    if (!employee) {
      throw new Error("The Odoo user has no employee");
    }

    return employee.id;
  })().catch((error: unknown) => {
    // Asked again on the next call instead of keeping the failure.
    employeeIdPromise = null;
    throw error;
  });

  return employeeIdPromise;
}

// Replaces the attendance of a day in Odoo with the blocks of its transferred
// entries: every own attendance touching the day is deleted, also blocks over
// several days, because only the Co-Worker writes attendance.
export async function writeAttendance(date: string): Promise<AttendanceResult> {
  const blocks = getAttendanceBlocks(await findTransferredTimes(date));
  const formatted = formatAttendanceBlocks(blocks);

  if (blocks.length === 0) {
    return { date, outcome: "skipped", blocks: "", message: "" };
  }

  try {
    const [employeeId, timeZone] = await Promise.all([getEmployeeId(), getOdooTimeZone()]);
    const toOdoo = (minutes: number) => toOdooDatetime(fromLocalTime(date, minutes, timeZone));
    // A break extension can push the last check-out past midnight.
    const rangeEnd = Math.max(MINUTES_PER_DAY, blocks.at(-1)!.checkOut);

    const existingIds = await callOdoo<number[]>(ATTENDANCE_MODEL, "search", {
      domain: [
        ["employee_id", "=", employeeId],
        ["check_in", "<", toOdoo(rangeEnd)],
        "|",
        ["check_out", "=", false],
        ["check_out", ">", toOdoo(0)],
      ],
    });

    // Deleted first, so the new blocks do not overlap the old ones.
    if (existingIds.length > 0) {
      await callOdoo<boolean>(ATTENDANCE_MODEL, "unlink", { ids: existingIds });
    }

    const ids = await callOdoo<number[]>(ATTENDANCE_MODEL, "create", {
      vals_list: blocks.map(({ checkIn, checkOut, breakMinutes }) => ({
        employee_id: employeeId,
        check_in: toOdoo(checkIn),
        check_out: toOdoo(checkOut),
        break_time: breakMinutes / 60,
      })),
    });

    // Odoo deducts its own statutory minimum if it is longer than break_time;
    // a mismatch is reported instead of guessing its rule.
    const records = await callOdoo<{ id: number; worked_hours: number }[]>(ATTENDANCE_MODEL, "read", {
      ids,
      fields: ["worked_hours"],
    });
    const mismatches = blocks.flatMap((block, index) => {
      const workedHours = records.find((record) => record.id === ids[index])?.worked_hours ?? 0;
      const expected = block.workedMinutes / 60;

      return Math.abs(workedHours - expected) > WORKED_TOLERANCE_HOURS
        ? [`Odoo counts ${formatDuration(Math.round(workedHours * 60))} h instead of ${formatDuration(block.workedMinutes)} h`]
        : [];
    });

    return { date, outcome: "written", blocks: formatted, message: mismatches.join(", ") };
  } catch (error) {
    console.error(error);

    const message = error instanceof Error ? error.message : "Attendance failed";

    return { date, outcome: "failed", blocks: formatted, message };
  }
}
