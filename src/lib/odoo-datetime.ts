// Odoo datetimes are "YYYY-MM-DD HH:MM:SS" in UTC.
export const toOdooDatetime = (date: Date) => date.toISOString().slice(0, 19).replace("T", " ");
export const fromOdooDatetime = (value: string) => new Date(`${value.replace(" ", "T")}Z`);

// The offset of a time zone at an instant in milliseconds, e.g. +1 h for
// Europe/Berlin in winter.
export function getTimeZoneOffset(instant: Date, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(instant)
      .map((part) => [part.type, Number(part.value)]),
  );

  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant.getTime();
}

// The instant of a local time in a time zone: day "YYYY-MM-DD" plus minutes
// since midnight (more than a day's minutes roll over to the next day).
export function fromLocalTime(day: string, minutes: number, timeZone: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  const local = Date.UTC(year, month - 1, date, 0, minutes);
  // The offset at the local time read as UTC is close enough to find the
  // right one; the second step corrects it around a DST switch.
  const guess = local - getTimeZoneOffset(new Date(local), timeZone);

  return new Date(local - getTimeZoneOffset(new Date(guess), timeZone));
}

// The day "YYYY-MM-DD" of an instant in a time zone.
export function toLocalDay(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
}

// The time "HH:MM" of an instant in a time zone.
export function toLocalTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).format(instant);
}
