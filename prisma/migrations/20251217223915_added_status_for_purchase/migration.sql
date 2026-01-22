/*
  Warnings:

  - The values [PENDING,IN_REVIEW] on the enum `PurchaseStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PurchaseStatus_new" AS ENUM ('DRAFT', 'IN_REVIEW_BY_CLIENT', 'PENDING_INVOICE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
ALTER TABLE "Purchase" ALTER COLUMN "status" TYPE "PurchaseStatus_new" USING ("status"::text::"PurchaseStatus_new");
ALTER TYPE "PurchaseStatus" RENAME TO "PurchaseStatus_old";
ALTER TYPE "PurchaseStatus_new" RENAME TO "PurchaseStatus";
DROP TYPE "PurchaseStatus_old";
COMMIT;
