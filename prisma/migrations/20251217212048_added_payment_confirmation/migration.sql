-- CreateEnum
CREATE TYPE "PaymentConfirmationType" AS ENUM ('PURCHASE', 'PAYMENT', 'SUBSCRIPTION');

-- CreateTable
CREATE TABLE "PaymentConfirmation" (
    "id" SERIAL NOT NULL,
    "type" "PaymentConfirmationType" NOT NULL,
    "purchaseId" INTEGER,
    "paymentId" INTEGER,
    "control" TEXT NOT NULL,
    "estado" TEXT,
    "codigo" TEXT,
    "descripcion" TEXT,
    "monto" DECIMAL(65,30),
    "factura" TEXT,
    "authid" TEXT,
    "referencia" TEXT,
    "rawData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,
    "branchId" INTEGER,

    CONSTRAINT "PaymentConfirmation_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PaymentConfirmation" ADD CONSTRAINT "PaymentConfirmation_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentConfirmation" ADD CONSTRAINT "PaymentConfirmation_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentConfirmation" ADD CONSTRAINT "PaymentConfirmation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentConfirmation" ADD CONSTRAINT "PaymentConfirmation_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
