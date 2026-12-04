import { formatDateTime, formatDayDateTime, formatRelativeTime } from "@/lib/date";

export type TimeProps = {
  isoString: string;
  // relative: "4 min ago"; day: "Today, 18:13".
  format: "relative" | "day";
};

// A point in time as short text; the full date and time is in the tooltip.
// Best rendered on the server; in a client component the relative text is computed again on
// hydration and only differs if a minute passed in between.
export function Time({ isoString, format }: TimeProps) {
  return (
    <time dateTime={isoString} data-tooltip={formatDateTime(isoString)}>
      {format === "relative" ? formatRelativeTime(isoString) : formatDayDateTime(isoString)}
    </time>
  );
}
