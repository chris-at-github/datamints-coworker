import { formatDateTime, formatDayDateTime, formatRelativeTime } from "@/lib/date";

export type AccessTimeProps = {
  isoString: string;
  // relative: "4 min ago"; day: "Today, 18:13".
  format: "relative" | "day";
};

// A point in time as short text; the full date and time is in the tooltip.
// Rendered on the server only, so the text does not change on hydration.
export function AccessTime({ isoString, format }: AccessTimeProps) {
  return (
    <time dateTime={isoString} data-tooltip={formatDateTime(isoString)}>
      {format === "relative" ? formatRelativeTime(isoString) : formatDayDateTime(isoString)}
    </time>
  );
}
