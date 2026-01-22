-- DropForeignKey
ALTER TABLE "RegisteredDevice" DROP CONSTRAINT "RegisteredDevice_purchaseId_fkey";

-- DropForeignKey
ALTER TABLE "RegisteredDevice" DROP CONSTRAINT "RegisteredDevice_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "RegisteredDevice" DROP CONSTRAINT "RegisteredDevice_userId_fkey";

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "has_multi_branches" BOOLEAN DEFAULT false;

-- AddForeignKey
ALTER TABLE "RegisteredDevice" ADD CONSTRAINT "RegisteredDevice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDevice" ADD CONSTRAINT "RegisteredDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDevice" ADD CONSTRAINT "RegisteredDevice_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE SET NULL ON UPDATE CASCADE;
