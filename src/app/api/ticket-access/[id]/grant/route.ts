import { answerFromOdoo } from "@/lib/odoo-route";
import { readJsonObject } from "@/lib/request";
import { grantAccess, TicketAccessError } from "@/lib/ticket-access-repository";

// Grants a pending request; body { candidate } with the key of the chosen
// ticket ("project-4479"), only needed if the number matched several tickets.
// Reads the ticket from Odoo, so Odoo failures answer 502.
export async function POST(request: Request, { params }: RouteContext<"/api/ticket-access/[id]/grant">) {
  const body = (await readJsonObject(request)) ?? {};

  if (body.candidate !== undefined && typeof body.candidate !== "string") {
    return Response.json({ error: "candidate must be a string" }, { status: 400 });
  }

  const candidate = body.candidate;
  const { id } = await params;

  return answerFromOdoo(async () => {
    try {
      const access = await grantAccess(id, candidate);

      return access ? Response.json({ access }) : Response.json({ error: "Release not found" }, { status: 404 });
    } catch (error) {
      if (error instanceof TicketAccessError) {
        return Response.json({ error: error.message }, { status: 409 });
      }

      throw error;
    }
  });
}
