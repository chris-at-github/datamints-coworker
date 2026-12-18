import { readJsonObject } from "@/lib/request";
import { checkIn } from "@/lib/timesheet-attendance";

// Checks in to Odoo for today's page: POST { pageId } answers a check-in result,
// also for failures in Odoo; 404 if the page does not exist.
export async function POST(request: Request) {
  const body = await readJsonObject(request);

  if (typeof body?.pageId !== "string") {
    return Response.json({ error: "pageId must be a string" }, { status: 400 });
  }

  const result = await checkIn(body.pageId);

  return result ? Response.json(result) : Response.json({ error: "Page not found" }, { status: 404 });
}
