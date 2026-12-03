-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TicketAccessDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "attachmentIds" TEXT NOT NULL DEFAULT '[]',
    "draftedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TicketAccessDraft_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TicketAccessDraft" ("accessId", "draftedAt", "id", "message", "updatedAt") SELECT "accessId", "draftedAt", "id", "message", "updatedAt" FROM "TicketAccessDraft";
DROP TABLE "TicketAccessDraft";
ALTER TABLE "new_TicketAccessDraft" RENAME TO "TicketAccessDraft";
CREATE UNIQUE INDEX "TicketAccessDraft_accessId_key" ON "TicketAccessDraft"("accessId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
