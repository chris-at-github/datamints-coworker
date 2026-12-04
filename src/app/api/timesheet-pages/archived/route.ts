import { formatDate, subtractDays } from "@/lib/date";
import { ARCHIVE_LISTED_DAYS } from "@/modules/Timesheet/entries";
import { findArchivedPageSummaries } from "@/lib/timesheet-repository";

// The archived pages of the listed days, newest first; older ones stay reachable by URL.
// A static segment wins over [id], so "archived" is never taken as a page id.
export async function GET() {
  const pages = await findArchivedPageSummaries(formatDate(subtractDays(new Date(), ARCHIVE_LISTED_DAYS)));

  return Response.json({ pages });
}
