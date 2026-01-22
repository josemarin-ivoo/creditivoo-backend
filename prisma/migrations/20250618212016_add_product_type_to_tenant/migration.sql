-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('DEVICE', 'PRODUCT', 'DEVICE_AND_PRODUCT');

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "productType" "ProductType" DEFAULT 'DEVICE';
