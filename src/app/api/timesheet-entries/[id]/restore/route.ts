import { restoreEntry } from "@/lib/timesheet-repository";

// Restores a deleted entry, as long as it is not removed for good.
export async function POST(_request: Request, { params }: RouteContext<"/api/timesheet-entries/[id]/restore">) {
  const entry = await restoreEntry((await params).id);

  return entry ? Response.json({ entry }) : Response.json({ error: "Entry not found" }, { status: 404 });
}
