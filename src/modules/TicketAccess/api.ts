import type { MessageAttachment, MessageDraft, MessageRecipient, StageAfterSending, StageOption, TicketAccess } from "./access";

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

// A failed request with the server's message; recipients or attachments come
// with a 409 of the send route when they changed in Odoo.
export class DraftRequestError extends Error {
  constructor(
    message: string,
    readonly recipients?: MessageRecipient[],
    readonly attachments?: MessageAttachment[],
  ) {
    super(message);
    this.name = "DraftRequestError";
  }
}

async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: init.body ? { "Content-Type": "application/json" } : undefined,
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (T & { error?: string; recipients?: MessageRecipient[]; attachments?: MessageAttachment[] })
    | null;

  if (!response.ok) {
    throw new DraftRequestError(
      body?.error ?? `${init.method ?? "GET"} ${url} failed with status ${response.status}`,
      body?.recipients,
      body?.attachments,
    );
  }

  return body as T;
}

export async function readRecipients(id: string): Promise<MessageRecipient[]> {
  return (await requestJson<{ recipients: MessageRecipient[] }>(accessUrl(id, "recipients"))).recipients;
}

export async function readAttachments(id: string): Promise<MessageAttachment[]> {
  return (await requestJson<{ attachments: MessageAttachment[] }>(accessUrl(id, "attachments"))).attachments;
}

// The name of the ticket's current stage (empty if unknown) and the stages it
// can go to after sending, besides "unchanged".
export type StageChoice = { current: string; options: StageOption[] };

export function readStageChoice(id: string): Promise<StageChoice> {
  return requestJson<StageChoice>(accessUrl(id, "stages"));
}

// The draft's choices besides its text.
export type DraftChoices = { attachmentIds: number[]; stageAfterSending: StageAfterSending };

export async function saveDraft(id: string, message: string, choices: DraftChoices): Promise<MessageDraft> {
  const body = JSON.stringify({ message, ...choices });

  return (await requestJson<{ draft: MessageDraft }>(accessUrl(id, "draft"), { method: "PUT", body })).draft;
}

export async function discardDraft(id: string): Promise<void> {
  const response = await fetch(accessUrl(id, "draft"), { method: "DELETE" });

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { error?: string } | null;

    throw new DraftRequestError(error?.error ?? `Discarding failed with status ${response.status}`);
  }
}

// Sends the text, the choices and the recipients the dialog showed.
export async function sendDraft(
  id: string,
  message: string,
  choices: DraftChoices,
  recipients: MessageRecipient[],
): Promise<number> {
  const body = JSON.stringify({
    message,
    ...choices,
    recipients: recipients.map(({ partnerId, delivery }) => ({ partnerId, delivery })),
  });

  return (await requestJson<{ messageId: number }>(accessUrl(id, "draft/send"), { method: "POST", body })).messageId;
}
