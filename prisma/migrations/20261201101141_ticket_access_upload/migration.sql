-- CreateTable
CREATE TABLE "TicketAccessUpload" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'prepared',
    "fileName" TEXT NOT NULL DEFAULT '',
    "mimeType" TEXT NOT NULL DEFAULT '',
    "size" INTEGER NOT NULL DEFAULT 0,
    "preparedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadedAt" DATETIME,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "TicketAccessUpload_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "TicketAccessUpload_expiresAt_idx" ON "TicketAccessUpload"("expiresAt");
