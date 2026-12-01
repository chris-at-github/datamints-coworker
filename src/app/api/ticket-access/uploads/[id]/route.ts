import path from "node:path";
import { MAX_FILE_BYTES } from "@/lib/ticket-access-files";
import { TicketAccessError } from "@/lib/ticket-access-repository";
import { storeUpload } from "@/lib/ticket-access-uploads";

// Room for the multipart boundaries and headers around the file.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 64 * 1024;

const refuse = (error: string, status = 400) => Response.json({ error }, { status });

// The one-time upload URL of ticket_access_prepare_upload: takes exactly one
// file as multipart form data (curl -F "file=@screenshot.png") and answers the
// upload id for ticket_access_add_note. Needs no MCP token, since the random
// id in the URL is the authorization and works once only.
export async function POST(request: Request, { params }: RouteContext<"/api/ticket-access/uploads/[id]">) {
  // Refused before reading the body, so a large file is not loaded at all.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return refuse(`The file is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`, 413);
  }

  const form = await request.formData().catch(() => null);
  const files = form ? [...form.values()].filter((value): value is File => value instanceof File) : [];

  if (files.length !== 1) {
    return refuse('Send exactly one file as multipart form data, e.g. curl -F "file=@screenshot.png" <url>.');
  }

  const [file] = files;
  const { id } = await params;

  try {
    const upload = await storeUpload(id, path.basename(file.name), Buffer.from(await file.arrayBuffer()));

    return Response.json({ uploadId: upload.id, fileName: upload.fileName, mimeType: upload.mimeType, size: upload.size });
  } catch (error) {
    if (error instanceof TicketAccessError) {
      return refuse(error.message);
    }

    throw error;
  }
}
