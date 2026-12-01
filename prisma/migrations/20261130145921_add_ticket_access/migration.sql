-- CreateTable
CREATE TABLE "TicketAccess" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "requestedNumber" TEXT NOT NULL,
    "candidates" TEXT NOT NULL DEFAULT '',
    "ticketId" TEXT,
    "parentId" TEXT,
    "requestedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "grantedAt" DATETIME,
    "revokedAt" DATETIME,
    "lastActivityAt" DATETIME,
    CONSTRAINT "TicketAccess_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TicketAccess_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "TicketAccess" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TicketAccessLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT,
    "tool" TEXT NOT NULL,
    "number" TEXT NOT NULL DEFAULT '',
    "ok" BOOLEAN NOT NULL,
    "error" TEXT NOT NULL DEFAULT '',
    "odooModel" TEXT NOT NULL DEFAULT '',
    "odooRecordId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TicketAccessLog_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "TicketAccess_status_idx" ON "TicketAccess"("status");

-- CreateIndex
CREATE INDEX "TicketAccessLog_accessId_createdAt_idx" ON "TicketAccessLog"("accessId", "createdAt");
