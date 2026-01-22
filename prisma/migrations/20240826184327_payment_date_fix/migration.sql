/*
  Warnings:

  - The values [CREDIT_CARD,DEBIT_CARD,PAYPAL] on the enum `PaymentMethod` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "PaymentMethod_new" AS ENUM ('NOT_SELECTED', 'MOBILE_PAYMENT', 'BANK_TRANSFER', 'CASH');
ALTER TABLE "Payment" ALTER COLUMN "method" TYPE "PaymentMethod_new" USING ("method"::text::"PaymentMethod_new");
ALTER TYPE "PaymentMethod" RENAME TO "PaymentMethod_old";
ALTER TYPE "PaymentMethod_new" RENAME TO "PaymentMethod";
DROP TYPE "PaymentMethod_old";
COMMIT;

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PaymentStatus" ADD VALUE 'SCHEDULED';
ALTER TYPE "PaymentStatus" ADD VALUE 'PENDING_CONFIRMATION';
ALTER TYPE "PaymentStatus" ADD VALUE 'PASS_DUE';

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "paymentDate" DROP DEFAULT;
