-- CreateEnum
CREATE TYPE "MobilePaymentStatus" AS ENUM ('FAILED', 'PENDING', 'COMPLETED');

-- CreateTable
CREATE TABLE "MobilePayment" (
    "id" SERIAL NOT NULL,
    "paymentId" INTEGER NOT NULL,
    "phone" TEXT NOT NULL,
    "bank" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "status" "MobilePaymentStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MobilePayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MobilePayment_paymentId_key" ON "MobilePayment"("paymentId");

-- AddForeignKey
ALTER TABLE "MobilePayment" ADD CONSTRAINT "MobilePayment_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
