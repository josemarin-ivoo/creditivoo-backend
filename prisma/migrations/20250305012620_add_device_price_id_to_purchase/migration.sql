-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "devicePriceId" INTEGER;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_devicePriceId_fkey" FOREIGN KEY ("devicePriceId") REFERENCES "DevicePrice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
