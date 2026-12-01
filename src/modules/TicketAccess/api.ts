import type { TicketAccess } from "./access";

// Throws with the server's message if it sent one, e.g. a ticket gone from Odoo.
async function requestAccess(url: string, body?: unknown): Promise<TicketAccess> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { error?: string } | null;

    throw new Error(error?.error ?? `POST ${url} failed with status ${response.status}`);
  }

  const { access } = (await response.json()) as { access: TicketAccess };

  return access;
}

const accessUrl = (id: string, action: string) => `/api/ticket-access/${encodeURIComponent(id)}/${action}`;

// The candidate key ("project-4479") is only needed if the number matched several tickets.
export function grantAccess(id: string, candidate?: string): Promise<TicketAccess> {
  return requestAccess(accessUrl(id, "grant"), { candidate });
}

export function revokeAccess(id: string): Promise<TicketAccess> {
  return requestAccess(accessUrl(id, "revoke"));
}
