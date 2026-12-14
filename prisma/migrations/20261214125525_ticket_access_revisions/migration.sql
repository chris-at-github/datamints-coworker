-- CreateTable
CREATE TABLE "TicketAccessRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT NOT NULL,
    "values" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "TicketAccessRevision_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TicketAccess" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "requestedNumber" TEXT NOT NULL,
    "candidates" TEXT NOT NULL DEFAULT '',
    "ticketId" TEXT,
    "parentTicketId" TEXT,
    "parentId" TEXT,
    "requestedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "grantedAt" DATETIME,
    "revokedAt" DATETIME,
    "lastActivityAt" DATETIME,
    "readHashes" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "TicketAccess_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TicketAccess_parentTicketId_fkey" FOREIGN KEY ("parentTicketId") REFERENCES "Ticket" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TicketAccess_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "TicketAccess" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_TicketAccess" ("candidates", "grantedAt", "id", "lastActivityAt", "parentId", "parentTicketId", "requestedAt", "requestedNumber", "revokedAt", "status", "ticketId") SELECT "candidates", "grantedAt", "id", "lastActivityAt", "parentId", "parentTicketId", "requestedAt", "requestedNumber", "revokedAt", "status", "ticketId" FROM "TicketAccess";
DROP TABLE "TicketAccess";
ALTER TABLE "new_TicketAccess" RENAME TO "TicketAccess";
CREATE INDEX "TicketAccess_status_idx" ON "TicketAccess"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "TicketAccessRevision_accessId_createdAt_idx" ON "TicketAccessRevision"("accessId", "createdAt");

-- CreateIndex
CREATE INDEX "TicketAccessRevision_expiresAt_idx" ON "TicketAccessRevision"("expiresAt");
