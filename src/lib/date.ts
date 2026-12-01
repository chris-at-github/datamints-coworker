// Formats as "YYYY-MM-DD" in local time; toISOString() would use UTC and can be off by a day.
export function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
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
