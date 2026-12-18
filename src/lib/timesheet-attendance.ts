import { callOdoo, getOdooTimeZone, getOdooUid } from "@/lib/odoo-client";
import { fromLocalTime, toLocalDay, toLocalTime, toOdooDatetime } from "@/lib/odoo-datetime";
import { formatDuration, parseTime } from "@/lib/time";
import { findPageDate, findStartTimes, findTransferredTimes } from "@/lib/timesheet-repository";
import {
  type AttendanceResult,
  type CheckInResult,
  formatAttendanceBlocks,
  getAttendanceBlocks,
} from "@/modules/Timesheet/attendance";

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

// Checks in at the earliest start of the page's entries (now if none has a
// start or it lies ahead) if the page is today's page in Odoo's time zone and
// Odoo has no own attendance for today. Open attendances of previous days are deleted
// first: they were never transferred, and Odoo allows only one open attendance.
// The transfer in the evening replaces the check-in with the booked blocks.
// Returns null if the page does not exist.
export async function checkIn(pageId: string): Promise<CheckInResult | null> {
  const date = await findPageDate(pageId);

  if (date === null) {
    return null;
  }

  try {
    const [employeeId, timeZone] = await Promise.all([getEmployeeId(), getOdooTimeZone()]);
    const now = new Date();

    if (date !== toLocalDay(now, timeZone)) {
      return { outcome: "not-today" };
    }

    const dayStart = toOdooDatetime(fromLocalTime(date, 0, timeZone));
    const staleIds = await callOdoo<number[]>(ATTENDANCE_MODEL, "search", {
      domain: [
        ["employee_id", "=", employeeId],
        ["check_in", "<", dayStart],
        ["check_out", "=", false],
      ],
    });

    if (staleIds.length > 0) {
      await callOdoo<boolean>(ATTENDANCE_MODEL, "unlink", { ids: staleIds });
    }

    const todayCount = await callOdoo<number>(ATTENDANCE_MODEL, "search_count", {
      domain: [
        ["employee_id", "=", employeeId],
        ["check_in", ">=", dayStart],
      ],
    });

    if (todayCount > 0) {
      return { outcome: "exists" };
    }

    const starts = (await findStartTimes(pageId)).map(parseTime).filter((minutes) => minutes !== null);
    const earliest = starts.length > 0 ? fromLocalTime(date, Math.min(...starts), timeZone) : now;
    const checkInAt = earliest < now ? earliest : now;

    await callOdoo<number[]>(ATTENDANCE_MODEL, "create", {
      vals_list: [{ employee_id: employeeId, check_in: toOdooDatetime(checkInAt) }],
    });

    return { outcome: "checked-in", checkIn: toLocalTime(checkInAt, timeZone) };
  } catch (error) {
    console.error(error);

    return { outcome: "failed", message: error instanceof Error ? error.message : "Check-in failed" };
  }
}
