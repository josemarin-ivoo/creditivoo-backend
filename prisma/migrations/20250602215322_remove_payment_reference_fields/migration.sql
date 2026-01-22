-- DropForeignKey
ALTER TABLE "PaymentReference" DROP CONSTRAINT "PaymentReference_paymentId_fkey";

-- AlterTable
ALTER TABLE "PaymentReference" ADD COLUMN     "paymentData" JSONB;

-- AddForeignKey
ALTER TABLE "PaymentReference" ADD CONSTRAINT "PaymentReference_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
