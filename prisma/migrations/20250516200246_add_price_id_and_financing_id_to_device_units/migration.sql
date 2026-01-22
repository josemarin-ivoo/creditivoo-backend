-- AlterTable
ALTER TABLE "DeviceUnits" ADD COLUMN     "devicePriceId" INTEGER,
ADD COLUMN     "financingTypeId" INTEGER;

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_devicePriceId_fkey" FOREIGN KEY ("devicePriceId") REFERENCES "DevicePrice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_financingTypeId_fkey" FOREIGN KEY ("financingTypeId") REFERENCES "FinancingType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
