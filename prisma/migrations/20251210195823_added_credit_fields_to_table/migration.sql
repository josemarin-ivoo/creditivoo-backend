-- AlterTable
ALTER TABLE "User" ADD COLUMN     "creditAvailable" DECIMAL(65,30) DEFAULT 0.00,
ADD COLUMN     "creditLimit" DECIMAL(65,30) DEFAULT 0.00,
ADD COLUMN     "creditStatus" "CreditStatus",
ADD COLUMN     "creditUsed" DECIMAL(65,30) DEFAULT 0.00,
ADD COLUMN     "hasActiveCredit" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastCreditTransactionAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "User_hasActiveCredit_idx" ON "User"("hasActiveCredit");

-- CreateIndex
CREATE INDEX "User_creditStatus_idx" ON "User"("creditStatus");
