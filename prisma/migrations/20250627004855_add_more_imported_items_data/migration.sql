/*
  Warnings:

  - You are about to drop the column `deviceId` on the `ProductDeviceImport` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `ProductDeviceImport` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "ProductDeviceImport" DROP CONSTRAINT "ProductDeviceImport_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "ProductDeviceImport" DROP CONSTRAINT "ProductDeviceImport_productId_fkey";

-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "is_imported" BOOLEAN DEFAULT false,
ADD COLUMN     "productDeviceImportId" INTEGER,
ADD COLUMN     "secondaryImportId" TEXT,
ADD COLUMN     "uniqueImportId" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "productDeviceImportId" INTEGER,
ADD COLUMN     "secondaryImportId" TEXT,
ADD COLUMN     "uniqueImportId" TEXT;

-- AlterTable
ALTER TABLE "ProductDeviceImport" DROP COLUMN "deviceId",
DROP COLUMN "productId";

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_productDeviceImportId_fkey" FOREIGN KEY ("productDeviceImportId") REFERENCES "ProductDeviceImport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_productDeviceImportId_fkey" FOREIGN KEY ("productDeviceImportId") REFERENCES "ProductDeviceImport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
