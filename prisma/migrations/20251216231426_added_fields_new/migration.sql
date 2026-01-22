/*
  Warnings:

  - You are about to drop the column `imei` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `isLocked` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `paidAllAtOnce` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `sellerLastName` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `sellerName` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `termsAccepted` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `termsAcceptedAt` on the `Purchase` table. All the data in the column will be lost.

*/
-- AlterEnum
ALTER TYPE "PurchaseStatus" ADD VALUE 'DRAFT';

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_devicePriceId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_productId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_productPriceId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_productUnitId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_termsAndConditionsId_fkey";

-- AlterTable
ALTER TABLE "ProductUnits" ADD COLUMN     "purchaseId" INTEGER;

-- AlterTable
ALTER TABLE "Purchase" DROP COLUMN "imei",
DROP COLUMN "isLocked",
DROP COLUMN "paidAllAtOnce",
DROP COLUMN "sellerLastName",
DROP COLUMN "sellerName",
DROP COLUMN "termsAccepted",
DROP COLUMN "termsAcceptedAt";

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_devicePriceId_fkey" FOREIGN KEY ("devicePriceId") REFERENCES "DevicePrice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_productPriceId_fkey" FOREIGN KEY ("productPriceId") REFERENCES "ProductPrice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_termsAndConditionsId_fkey" FOREIGN KEY ("termsAndConditionsId") REFERENCES "TermsAndConditions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
