-- AlterTable
ALTER TABLE "FinancingType" ADD COLUMN     "financingCategoryId" INTEGER;

-- CreateTable
CREATE TABLE "FinancingCategory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDeleted" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,
    "branchId" INTEGER,

    CONSTRAINT "FinancingCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FinancingCategory_tenantId_idx" ON "FinancingCategory"("tenantId");

-- AddForeignKey
ALTER TABLE "FinancingCategory" ADD CONSTRAINT "FinancingCategory_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancingCategory" ADD CONSTRAINT "FinancingCategory_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancingType" ADD CONSTRAINT "FinancingType_financingCategoryId_fkey" FOREIGN KEY ("financingCategoryId") REFERENCES "FinancingCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
