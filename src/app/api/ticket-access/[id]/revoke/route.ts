import { revokeAccess } from "@/lib/ticket-access-repository";

// Revokes a pending request or an active release; every further MCP call for
// the ticket fails. Revoking twice changes nothing.
export async function POST(_request: Request, { params }: RouteContext<"/api/ticket-access/[id]/revoke">) {
  const access = await revokeAccess((await params).id);

  return access ? Response.json({ access }) : Response.json({ error: "Release not found" }, { status: 404 });
}
