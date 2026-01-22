-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "productId" INTEGER,
ADD COLUMN     "productPriceId" INTEGER,
ALTER COLUMN "deviceId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ProductUnits" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "productPriceId" INTEGER NOT NULL,
    "inventoryId" INTEGER,
    "is_deleted" BOOLEAN DEFAULT false,
    "tenantId" INTEGER,
    "metadata" JSONB,
    "financingTypeId" INTEGER,
    "status" "InventoryStatus" NOT NULL DEFAULT 'IN_STOCK',
    "availability" "Status" NOT NULL DEFAULT 'AVAILABLE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductUnits_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_financingTypeId_fkey" FOREIGN KEY ("financingTypeId") REFERENCES "FinancingType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_productPriceId_fkey" FOREIGN KEY ("productPriceId") REFERENCES "ProductPrice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "Inventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_productPriceId_fkey" FOREIGN KEY ("productPriceId") REFERENCES "ProductPrice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
