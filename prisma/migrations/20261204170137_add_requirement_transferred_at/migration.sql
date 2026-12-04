-- AlterTable
ALTER TABLE "Requirement" ADD COLUMN "transferredAt" DATETIME;

-- Transferred requirements start with their last change, the closest known time.
UPDATE "Requirement" SET "transferredAt" = "updatedAt" WHERE "status" = 'transferred';
