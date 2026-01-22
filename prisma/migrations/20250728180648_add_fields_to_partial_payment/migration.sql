-- AlterTable
ALTER TABLE "PartialPayment" ADD COLUMN     "is_deleted" BOOLEAN DEFAULT false,
ADD COLUMN     "paymentMethodTenantId" INTEGER,
ADD COLUMN     "paymentReferenceId" INTEGER;

-- AddForeignKey
ALTER TABLE "PartialPayment" ADD CONSTRAINT "PartialPayment_paymentReferenceId_fkey" FOREIGN KEY ("paymentReferenceId") REFERENCES "PaymentReference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartialPayment" ADD CONSTRAINT "PartialPayment_paymentMethodTenantId_fkey" FOREIGN KEY ("paymentMethodTenantId") REFERENCES "PaymentMethodTenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
