/*
  Warnings:

  - You are about to drop the column `paymentId` on the `PaymentReference` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "PaymentReference" DROP CONSTRAINT "PaymentReference_paymentId_fkey";

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "paymentReferenceId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentReference" DROP COLUMN "paymentId";

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_paymentReferenceId_fkey" FOREIGN KEY ("paymentReferenceId") REFERENCES "PaymentReference"("id") ON DELETE SET NULL ON UPDATE CASCADE;
