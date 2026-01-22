-- CreateEnum
CREATE TYPE "PaymentOrderMethod" AS ENUM ('NOT_SELECTED', 'MEGASOFT', 'MOBILE_PAYMENT', 'BANK_TRANSFER', 'CASH', 'CUSTOM_FIELD');

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "paymentOrderId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentOrder" ADD COLUMN     "paymentMethod" "PaymentOrderMethod" NOT NULL DEFAULT 'NOT_SELECTED';

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_paymentOrderId_fkey" FOREIGN KEY ("paymentOrderId") REFERENCES "PaymentOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
