import type { ShowToastOptions } from "@/components/Toast/Toast";
import { formatTime, parseTime } from "@/lib/time";

// A gap between entries of at least this length starts a new attendance block.
const BLOCK_GAP_MINUTES = 2 * 60;

// Statutory minimum break by worked time, longest threshold first.
const STATUTORY_BREAKS = [
  { workedOver: 9 * 60, breakMinutes: 45 },
  { workedOver: 6 * 60, breakMinutes: 30 },
];

// One attendance in minutes since midnight of the day; checkOut can pass
// midnight when the break extends the block.
export type AttendanceBlock = {
  checkIn: number;
  checkOut: number;
  breakMinutes: number;
  workedMinutes: number;
};

// The attendance written for one day after a transfer; "skipped" if no
// transferred entry of the day has start and end, Odoo stays untouched then.
// A "written" result can carry a warning in message.
export type AttendanceResult = {
  date: string;
  outcome: "written" | "skipped" | "failed";
  // E.g. "08:00–17:30, 21:00–22:00".
  blocks: string;
  message: string;
};

type Interval ={ start: number; end: number };

function getStatutoryBreak(workedMinutes: number): number {
  return STATUTORY_BREAKS.find(({ workedOver }) => workedMinutes > workedOver)?.breakMinutes ?? 0;
}

// Sorted, with overlapping or touching intervals merged, so overlapping
// entries count once.
function mergeIntervals(intervals: Interval[]): Interval[] {
  const merged: Interval[] = [];

  for (const interval of [...intervals].sort((a, b) => a.start - b.start)) {
    const last = merged.at(-1);

    if (last && interval.start <= last.end) {
      last.end = Math.max(last.end, interval.end);
    } else {
      merged.push({ ...interval });
    }
  }

  return merged;
}

function toBlock(segments: Interval[]): AttendanceBlock {
  const checkIn = segments[0].start;
  const workedMinutes = segments.reduce((sum, { start, end }) => sum + end - start, 0);
  const gapMinutes = segments.at(-1)!.end - checkIn - workedMinutes;
  // The break covers the gaps; if they are shorter than the statutory minimum,
  // the block gets longer, so Odoo's worked hours match the booked time.
  const breakMinutes = Math.max(gapMinutes, getStatutoryBreak(workedMinutes));

  return { checkIn, checkOut: checkIn + workedMinutes + breakMinutes, breakMinutes, workedMinutes };
}

// The attendance blocks of a day from the start and end times of its entries;
// entries without both times or with an end not after the start are ignored.
export function getAttendanceBlocks(entries: { startTime: string; endTime: string }[]): AttendanceBlock[] {
  const intervals = entries.flatMap(({ startTime, endTime }) => {
    const start = parseTime(startTime);
    const end = parseTime(endTime);

    return start !== null && end !== null && end > start ? [{ start, end }] : [];
  });

  const groups: Interval[][] = [];

  for (const segment of mergeIntervals(intervals)) {
    const group = groups.at(-1);

    if (group && segment.start - group.at(-1)!.end < BLOCK_GAP_MINUTES) {
      group.push(segment);
    } else {
      groups.push([segment]);
    }
  }

  return groups.map(toBlock);
}

// E.g. "08:00–17:30, 21:00–22:00"; a check-out after midnight shows as 24:15.
export function formatAttendanceBlocks(blocks: AttendanceBlock[]): string {
  return blocks.map(({ checkIn, checkOut }) => `${formatTime(checkIn)}–${formatTime(checkOut)}`).join(", ");
}

// One toast per written or failed day; skipped days show none.
export function getAttendanceToasts(attendances: AttendanceResult[]): ShowToastOptions[] {
  return attendances.flatMap(({ outcome, blocks, message }): ShowToastOptions[] => {
    if (outcome === "skipped") {
      return [];
    }

    if (outcome === "failed") {
      return [{ title: "Attendance not written", description: message, type: "error" }];
    }

    return [{ title: `Attendance ${blocks}`, description: message || undefined, type: message ? "error" : "success" }];
  });
}

// The check-in after the first filled entry of today's page, checkIn as "HH:MM"; "exists" if Odoo
// has an attendance for today already, "not-today" for pages of other days.
export type CheckInResult =
  | { outcome: "checked-in"; checkIn: string }
  | { outcome: "exists" | "not-today" }
  | { outcome: "failed"; message: string };

// Only a new check-in or a failure shows a toast.
export function getCheckInToast(result: CheckInResult): ShowToastOptions | null {
  if (result.outcome === "checked-in") {
    return { title: `Checked in at ${result.checkIn}`, type: "success" };
  }

  if (result.outcome === "failed") {
    return { title: "Check-in failed", description: result.message, type: "error" };
  }

  return null;
}
