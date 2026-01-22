-- AlterTable
ALTER TABLE "DeviceUnits" ADD COLUMN     "inventoryId" INTEGER;

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "Inventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
