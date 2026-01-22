/*
  Warnings:

  - A unique constraint covering the columns `[deviceUnitId]` on the table `Purchase` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "deviceUnitId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_deviceUnitId_key" ON "Purchase"("deviceUnitId");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_deviceUnitId_fkey" FOREIGN KEY ("deviceUnitId") REFERENCES "DeviceUnits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
