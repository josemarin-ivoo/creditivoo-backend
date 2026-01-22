/*
  Warnings:

  - You are about to drop the column `paymentId` on the `MobilePayment` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "MobilePayment" DROP CONSTRAINT "MobilePayment_paymentId_fkey";

-- DropIndex
DROP INDEX "MobilePayment_paymentId_key";

-- AlterTable
ALTER TABLE "MobilePayment" DROP COLUMN "paymentId",
ADD COLUMN     "tenantId" INTEGER;

-- CreateTable
CREATE TABLE "PaymentMobilePayment" (
    "id" SERIAL NOT NULL,
    "paymentId" INTEGER NOT NULL,
    "mobilePaymentId" INTEGER NOT NULL,

    CONSTRAINT "PaymentMobilePayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMobilePayment_paymentId_mobilePaymentId_key" ON "PaymentMobilePayment"("paymentId", "mobilePaymentId");

-- AddForeignKey
ALTER TABLE "MobilePayment" ADD CONSTRAINT "MobilePayment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMobilePayment" ADD CONSTRAINT "PaymentMobilePayment_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMobilePayment" ADD CONSTRAINT "PaymentMobilePayment_mobilePaymentId_fkey" FOREIGN KEY ("mobilePaymentId") REFERENCES "MobilePayment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
