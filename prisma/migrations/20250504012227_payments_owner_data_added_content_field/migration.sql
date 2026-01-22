-- AlterTable
ALTER TABLE "PaymentOwnerData" ADD COLUMN     "data" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;
