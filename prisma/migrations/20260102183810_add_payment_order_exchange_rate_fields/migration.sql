-- AlterTable
ALTER TABLE "PaymentOrder" ADD COLUMN     "amountUsd" DECIMAL(65,30),
ADD COLUMN     "exchangeRate" DECIMAL(65,30);
