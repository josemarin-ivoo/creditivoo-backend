-- DropIndex
DROP INDEX "Device_model_number_key";

-- AlterTable
ALTER TABLE "Device" ALTER COLUMN "model_number" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "is_imported" BOOLEAN DEFAULT false;

-- CreateTable
CREATE TABLE "ProductDeviceImport" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER,
    "deviceId" INTEGER,
    "userId" INTEGER,
    "tenantId" INTEGER,
    "fileName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductDeviceImport_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ProductDeviceImport" ADD CONSTRAINT "ProductDeviceImport_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductDeviceImport" ADD CONSTRAINT "ProductDeviceImport_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductDeviceImport" ADD CONSTRAINT "ProductDeviceImport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductDeviceImport" ADD CONSTRAINT "ProductDeviceImport_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
