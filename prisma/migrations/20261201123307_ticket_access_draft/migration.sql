-- CreateTable
CREATE TABLE "TicketAccessDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accessId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "draftedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TicketAccessDraft_accessId_fkey" FOREIGN KEY ("accessId") REFERENCES "TicketAccess" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "TicketAccessDraft_accessId_key" ON "TicketAccessDraft"("accessId");
