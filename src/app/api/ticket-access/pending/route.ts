import { findOpenDrafts } from "@/lib/ticket-access-drafts";
import { findPendingRequests } from "@/lib/ticket-access-repository";

// Requests and customer message drafts waiting for the user; polled by the
// sidebar for its badge and the notifications.
export async function GET() {
  const [requests, drafts] = await Promise.all([findPendingRequests(), findOpenDrafts()]);

  return Response.json({ requests, drafts });
}
