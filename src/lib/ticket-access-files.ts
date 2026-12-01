// Server only: the file types Ticket Access accepts for uploads and how it
// checks that a file is what its extension claims.
import { TicketAccessError } from "@/lib/ticket-access-repository";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

// "image" goes to Claude Code as image content, "text" as text; the others
// are only attached.
type FileKind = "image" | "pdf" | "xlsx" | "text";

type FileType = { mimeType: string; kind: FileKind };

const FILE_TYPES: Record<string, FileType> = {
  png: { mimeType: "image/png", kind: "image" },
  jpg: { mimeType: "image/jpeg", kind: "image" },
  jpeg: { mimeType: "image/jpeg", kind: "image" },
  webp: { mimeType: "image/webp", kind: "image" },
  gif: { mimeType: "image/gif", kind: "image" },
  pdf: { mimeType: "application/pdf", kind: "pdf" },
  xlsx: { mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", kind: "xlsx" },
  csv: { mimeType: "text/csv", kind: "text" },
  txt: { mimeType: "text/plain", kind: "text" },
  log: { mimeType: "text/plain", kind: "text" },
  json: { mimeType: "application/json", kind: "text" },
  md: { mimeType: "text/markdown", kind: "text" },
};

export const ALLOWED_EXTENSIONS = Object.keys(FILE_TYPES);

const extensionOf = (fileName: string) => fileName.split(".").pop()?.toLowerCase() ?? "";

// The type of a file by its extension, or null if it is not allowed.
export function getFileType(fileName: string): FileType | null {
  return FILE_TYPES[extensionOf(fileName)] ?? null;
}

const startsWith = (bytes: Buffer, signature: string, offset = 0) =>
  bytes.subarray(offset, offset + signature.length).equals(Buffer.from(signature, "latin1"));

// An XLSX file is a ZIP archive with the workbook as entry. Entry names are
// stored uncompressed in the archive, so a search for the name is enough;
// rejected: unpacking the archive with a ZIP library just for this check.
const isXlsx = (bytes: Buffer) => startsWith(bytes, "PK\x03\x04") && bytes.includes("xl/workbook.xml", 0, "latin1");

function isUtf8Text(bytes: Buffer): boolean {
  if (bytes.includes(0)) {
    return false;
  }

  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);

    return true;
  } catch {
    return false;
  }
}

const SIGNATURES: Record<string, (bytes: Buffer) => boolean> = {
  "image/png": (bytes) => startsWith(bytes, "\x89PNG\r\n\x1a\n"),
  "image/jpeg": (bytes) => startsWith(bytes, "\xff\xd8\xff"),
  "image/gif": (bytes) => startsWith(bytes, "GIF87a") || startsWith(bytes, "GIF89a"),
  "image/webp": (bytes) => startsWith(bytes, "RIFF") && startsWith(bytes, "WEBP", 8),
  "application/pdf": (bytes) => startsWith(bytes, "%PDF-"),
};

// Checks size, extension and content of an uploaded file and returns its MIME
// type; a violation throws a message for Claude Code.
export function checkFile(fileName: string, bytes: Buffer): string {
  const type = getFileType(fileName);

  if (!type) {
    throw new TicketAccessError(`"${fileName}" has a type that is not allowed; allowed are ${ALLOWED_EXTENSIONS.join(", ")}.`);
  }

  if (bytes.length === 0) {
    throw new TicketAccessError(`"${fileName}" is empty.`);
  }

  if (bytes.length > MAX_FILE_BYTES) {
    throw new TicketAccessError(`"${fileName}" is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
  }

  const matches =
    type.kind === "text" ? isUtf8Text(bytes) : type.kind === "xlsx" ? isXlsx(bytes) : SIGNATURES[type.mimeType](bytes);

  if (!matches) {
    throw new TicketAccessError(
      type.kind === "text"
        ? `"${fileName}" is no UTF-8 text file.`
        : `The content of "${fileName}" does not match its extension.`,
    );
  }

  return type.mimeType;
}
