-- CreateTable
CREATE TABLE "PaymentOwnerData" (
    "id" SERIAL NOT NULL,
    "paymentMethodTenantId" INTEGER NOT NULL,
    "tenantId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentOwnerData_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PaymentOwnerData" ADD CONSTRAINT "PaymentOwnerData_paymentMethodTenantId_fkey" FOREIGN KEY ("paymentMethodTenantId") REFERENCES "PaymentMethodTenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOwnerData" ADD CONSTRAINT "PaymentOwnerData_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
