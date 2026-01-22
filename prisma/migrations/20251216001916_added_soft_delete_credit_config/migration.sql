/*
  Warnings:

  - You are about to drop the column `tenantId` on the `CreditConfig` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "CreditConfig" DROP CONSTRAINT "CreditConfig_tenantId_fkey";

-- DropIndex
DROP INDEX "CreditConfig_tenantId_idx";

-- DropIndex
DROP INDEX "CreditConfig_tenantId_key";

-- AlterTable
ALTER TABLE "CreditConfig" DROP COLUMN "tenantId";

-- AlterTable
ALTER TABLE "CreditScoreConfig" ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "name" TEXT;

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "creditConfigId" INTEGER;

-- AddForeignKey
ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_creditConfigId_fkey" FOREIGN KEY ("creditConfigId") REFERENCES "CreditConfig"("id") ON DELETE SET NULL ON UPDATE CASCADE;
