import { findPendingRequests } from "@/lib/ticket-access-repository";

// Requests waiting for the user; polled by the sidebar for its badge and
// the notifications.
export async function GET() {
  return Response.json({ requests: await findPendingRequests() });
}
