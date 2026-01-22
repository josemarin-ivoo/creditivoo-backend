-- AlterTable
ALTER TABLE "MobilePayment" ADD COLUMN     "exchangeRateBs" DECIMAL(65,30);

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "penaltyAmount" DECIMAL(65,30);
