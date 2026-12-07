import { findCoworked } from "@/lib/ticket-picker";

// Tickets of Ticket Forge and Ticket Access; works without Odoo.
export async function GET() {
  return Response.json({ rows: await findCoworked() });
}
