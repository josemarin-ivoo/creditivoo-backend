-- AlterTable
ALTER TABLE "DeviceUnits" ADD COLUMN     "userId" INTEGER;

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
