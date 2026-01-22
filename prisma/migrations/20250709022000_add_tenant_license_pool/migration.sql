-- AlterTable
ALTER TABLE "LicensePool" ADD COLUMN     "tenantId" INTEGER;

-- AddForeignKey
ALTER TABLE "LicensePool" ADD CONSTRAINT "LicensePool_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
