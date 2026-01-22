/*
  Warnings:

  - A unique constraint covering the columns `[productUnitId]` on the table `Purchase` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "productUnitId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_productUnitId_key" ON "Purchase"("productUnitId");

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_productUnitId_fkey" FOREIGN KEY ("productUnitId") REFERENCES "ProductUnits"("id") ON DELETE CASCADE ON UPDATE CASCADE;
