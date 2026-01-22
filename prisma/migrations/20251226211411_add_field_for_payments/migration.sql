-- AlterTable
ALTER TABLE "PaymentOrder" ADD COLUMN     "factura" TEXT;

-- CreateIndex
CREATE INDEX "PaymentOrder_factura_idx" ON "PaymentOrder"("factura");
