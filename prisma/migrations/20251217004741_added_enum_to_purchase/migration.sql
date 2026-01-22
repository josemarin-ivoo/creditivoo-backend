/*
  Warnings:

  - A unique constraint covering the columns `[invoiceNumber]` on the table `Purchase` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "PurchaseStatus" ADD VALUE 'IN_REVIEW';

-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "invoiceNumber" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_invoiceNumber_key" ON "Purchase"("invoiceNumber");
