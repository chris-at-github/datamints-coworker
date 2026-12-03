-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TicketAccessDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachmentIds" TEXT NOT NULL DEFAULT '[]',
    "stageAfterSending" TEXT NOT NULL DEFAULT 'unchanged',
    "draftedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TicketAccessDraft_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TicketAccessDraft" ("accessId", "attachmentIds", "draftedAt", "id", "message", "updatedAt") SELECT "accessId", "attachmentIds", "draftedAt", "id", "message", "updatedAt" FROM "TicketAccessDraft";
DROP TABLE "TicketAccessDraft";
ALTER TABLE "new_TicketAccessDraft" RENAME TO "TicketAccessDraft";
CREATE UNIQUE INDEX "TicketAccessDraft_accessId_key" ON "TicketAccessDraft"("accessId");
CREATE TABLE "new_TicketAccessLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT,
    "tool" TEXT NOT NULL,
    "number" TEXT NOT NULL DEFAULT '',
    "ok" BOOLEAN NOT NULL,
    "error" TEXT NOT NULL DEFAULT '',
    "detail" TEXT NOT NULL DEFAULT '',
    "odooModel" TEXT NOT NULL DEFAULT '',
    "odooRecordId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TicketAccessLog_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TicketAccessLog" ("accessId", "createdAt", "error", "id", "number", "odooModel", "odooRecordId", "ok", "tool") SELECT "accessId", "createdAt", "error", "id", "number", "odooModel", "odooRecordId", "ok", "tool" FROM "TicketAccessLog";
DROP TABLE "TicketAccessLog";
ALTER TABLE "new_TicketAccessLog" RENAME TO "TicketAccessLog";
CREATE INDEX "TicketAccessLog_accessId_createdAt_idx" ON "TicketAccessLog"("accessId", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
