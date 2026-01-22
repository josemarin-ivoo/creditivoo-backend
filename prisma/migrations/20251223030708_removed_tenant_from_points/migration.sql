/*
  Warnings:

  - You are about to drop the column `tenantId` on the `PointConfig` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "PointConfig" DROP CONSTRAINT "PointConfig_tenantId_fkey";

-- DropIndex
DROP INDEX "PointConfig_tenantId_key";

-- AlterTable
ALTER TABLE "PointConfig" DROP COLUMN "tenantId";

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "pointConfigId" INTEGER;

-- AddForeignKey
ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_pointConfigId_fkey" FOREIGN KEY ("pointConfigId") REFERENCES "PointConfig"("id") ON DELETE SET NULL ON UPDATE CASCADE;
