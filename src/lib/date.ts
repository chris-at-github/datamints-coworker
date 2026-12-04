// Formats as "YYYY-MM-DD" in local time; toISOString() would use UTC and can be off by a day.
export function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

// A day as "YYYY-MM-DD" as a date at midnight in local time; new Date("YYYY-MM-DD") would be UTC.
export function parseDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);

  return new Date(year, month - 1, date);
}

const WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-US", { weekday: "short" });

// "Fri" for "2026-12-04".
export function formatWeekday(day: string): string {
  return WEEKDAY_FORMAT.format(parseDay(day));
}

// "04.12.2026" for "2026-12-04".
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-");

  return `${date}.${month}.${year}`;
}

// "Fri 04.12.2026", e.g. in menus and toasts.
export function formatDayLabel(day: string): string {
  return `${formatWeekday(day)} ${formatDay(day)}`;
}

// The day the given number of days before the date, for date ranges.
export function subtractDays(date: Date, days: number): Date {
  const result = new Date(date);

  result.setDate(result.getDate() - days);

  return result;
}

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" });

// Date and time as shown in the lists, e.g. "30.11.2026, 15:24".
export function formatDateTime(isoString: string): string {
  return DATE_TIME_FORMAT.format(new Date(isoString));
}

const pad = (value: number) => String(value).padStart(2, "0");

// Whole days between the calendar days of two dates in local time (0 = same day).
function dayDifference(earlier: Date, later: Date): number {
  const start = new Date(earlier);
  const end = new Date(later);

  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

// "Today, 18:13", "Yesterday, 09:02", otherwise the full date and time.
export function formatDayDateTime(isoString: string, now = new Date()): string {
  const date = new Date(isoString);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const days = dayDifference(date, now);

  if (days === 0) {
    return `Today, ${time}`;
  }

  return days === 1 ? `Yesterday, ${time}` : formatDateTime(isoString);
}

// Minutes from the date until now; negative for a date in the future.
export const minutesSince = (isoString: string, now = new Date()) => (now.getTime() - new Date(isoString).getTime()) / 60_000;

// "just now", "4 min ago", "3 h ago", "yesterday", "5 days ago".
export function formatRelativeTime(isoString: string, now = new Date()): string {
  const minutes = Math.round(minutesSince(isoString, now));

  if (minutes < 1) {
    return "just now";
  }

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.round(minutes / 60);

  if (hours < 24) {
    return `${hours} h ago`;
  }

  const days = Math.round(hours / 24);

  return days === 1 ? "yesterday" : `${days} days ago`;
}
