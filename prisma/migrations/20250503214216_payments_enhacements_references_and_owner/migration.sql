-- CreateEnum
CREATE TYPE "PaymentMethodType" AS ENUM ('CASH', 'MOBILE', 'BANK', 'CUSTOM_FIELD');

-- AlterTable
ALTER TABLE "PaymentMethodTenant" ADD COLUMN     "isDefault" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "type" "PaymentMethodType" NOT NULL DEFAULT 'CUSTOM_FIELD';

-- CreateTable
CREATE TABLE "PaymentReference" (
    "id" SERIAL NOT NULL,
    "data" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,
    "paymentId" INTEGER,
    "paymentMethodTenantId" INTEGER,

    CONSTRAINT "PaymentReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentOwnerField" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "hint" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,
    "paymentMethodTenantId" INTEGER,

    CONSTRAINT "PaymentOwnerField_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PaymentReference" ADD CONSTRAINT "PaymentReference_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentReference" ADD CONSTRAINT "PaymentReference_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentReference" ADD CONSTRAINT "PaymentReference_paymentMethodTenantId_fkey" FOREIGN KEY ("paymentMethodTenantId") REFERENCES "PaymentMethodTenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOwnerField" ADD CONSTRAINT "PaymentOwnerField_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOwnerField" ADD CONSTRAINT "PaymentOwnerField_paymentMethodTenantId_fkey" FOREIGN KEY ("paymentMethodTenantId") REFERENCES "PaymentMethodTenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
