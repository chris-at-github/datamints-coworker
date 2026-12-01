// Server only: files Claude Code uploads for a note. The MCP tool prepares a
// one-time upload URL, curl sends the file to it, and the note tool attaches
// it in Odoo. Until then the file waits in tmp/ticket-access-uploads/.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { checkFile } from "@/lib/ticket-access-files";
import { TicketAccessError } from "@/lib/ticket-access-repository";

const UPLOAD_DIRECTORY = path.join(process.cwd(), "tmp", "ticket-access-uploads");
const URL_LIFETIME_MS = 10 * 60 * 1000;
const FILE_LIFETIME_MS = 60 * 60 * 1000;

// The id comes from the URL; anything but a UUID never reaches the file system.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const filePath = (id: string) => path.join(UPLOAD_DIRECTORY, id);

export type StoredUpload = { id: string; fileName: string; mimeType: string; size: number };

export type UploadFile = StoredUpload & { bytes: Buffer };

// Removes uploads whose URL was not used in time or whose file was not
// attached in time. There is no scheduler, so every prepare, upload and
// attach call runs it; a leftover waits until the next of these calls.
export async function cleanupExpiredUploads(): Promise<void> {
  const expired = await prisma.ticketAccessUpload.findMany({ where: { expiresAt: { lt: new Date() } }, select: { id: true } });

  await deleteUploads(expired.map(({ id }) => id));
}

export async function deleteUploads(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  await Promise.all(ids.map((id) => rm(filePath(id), { force: true })));
  await prisma.ticketAccessUpload.deleteMany({ where: { id: { in: ids } } });
}

// A new upload for a release; its random id is part of the upload URL and is
// the only authorization of the upload.
export async function prepareUpload(accessId: string): Promise<{ id: string; expiresAt: Date }> {
  await cleanupExpiredUploads();

  const expiresAt = new Date(Date.now() + URL_LIFETIME_MS);
  const { id } = await prisma.ticketAccessUpload.create({ data: { id: crypto.randomUUID(), accessId, expiresAt } });

  return { id, expiresAt };
}

// Checks and stores the file of a prepared upload; the URL works once and
// only while the release is active.
export async function storeUpload(id: string, fileName: string, bytes: Buffer): Promise<StoredUpload> {
  await cleanupExpiredUploads();

  const upload = UUID_PATTERN.test(id)
    ? await prisma.ticketAccessUpload.findUnique({ where: { id }, include: { access: { select: { status: true } } } })
    : null;

  // An expired upload was removed by the cleanup above.
  if (!upload) {
    throw new TicketAccessError("The upload URL is unknown or expired; prepare a new one with ticket_access_prepare_upload.");
  }

  if (upload.status !== "prepared") {
    throw new TicketAccessError("The upload URL was already used; prepare a new one with ticket_access_prepare_upload.");
  }

  if (upload.access.status !== "active") {
    throw new TicketAccessError("The release of the ticket is no longer active.");
  }

  const mimeType = checkFile(fileName, bytes);
  const now = new Date();
  // Only one of two parallel uploads to the same URL gets the prepared row.
  const { count } = await prisma.ticketAccessUpload.updateMany({
    where: { id, status: "prepared" },
    data: {
      status: "uploaded",
      fileName,
      mimeType,
      size: bytes.length,
      uploadedAt: now,
      expiresAt: new Date(now.getTime() + FILE_LIFETIME_MS),
    },
  });

  if (count === 0) {
    throw new TicketAccessError("The upload URL was already used; prepare a new one with ticket_access_prepare_upload.");
  }

  try {
    await mkdir(UPLOAD_DIRECTORY, { recursive: true });
    await writeFile(filePath(id), bytes);
  } catch (error) {
    await deleteUploads([id]);
    throw error;
  }

  return { id, fileName, mimeType, size: bytes.length };
}

// The uploaded files for a note of a release; an unknown, expired, not yet
// uploaded or foreign upload refuses all of them.
export async function findUploadsForAttaching(ids: string[], accessId: string): Promise<UploadFile[]> {
  await cleanupExpiredUploads();

  const uniqueIds = [...new Set(ids)];
  const rows = await prisma.ticketAccessUpload.findMany({ where: { id: { in: uniqueIds.filter((id) => UUID_PATTERN.test(id)) } } });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const uploads: StoredUpload[] = [];

  for (const id of uniqueIds) {
    const row = byId.get(id);

    if (!row) {
      throw new TicketAccessError(`Upload ${id} is unknown or expired; upload the file again.`);
    }

    if (row.accessId !== accessId) {
      throw new TicketAccessError(`Upload ${id} belongs to another ticket or release.`);
    }

    if (row.status !== "uploaded") {
      throw new TicketAccessError(`Upload ${id} has no file yet; send it to the upload URL first.`);
    }

    uploads.push({ id, fileName: row.fileName, mimeType: row.mimeType, size: row.size });
  }

  return Promise.all(uploads.map(async (upload) => ({ ...upload, bytes: await readFile(filePath(upload.id)) })));
}
