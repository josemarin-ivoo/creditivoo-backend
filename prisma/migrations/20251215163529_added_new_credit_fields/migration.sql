-- CreateEnum
CREATE TYPE "CreditTransactionSource" AS ENUM ('SCORE_BASED', 'MANUAL', 'SYSTEM');

-- AlterTable
ALTER TABLE "CreditTransaction" ADD COLUMN     "score" INTEGER,
ADD COLUMN     "scoreRange" TEXT,
ADD COLUMN     "source" "CreditTransactionSource" NOT NULL DEFAULT 'SYSTEM';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "currentScore" INTEGER,
ADD COLUMN     "scoreUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "CreditScoreConfig" (
    "id" SERIAL NOT NULL,
    "scoreRanges" JSONB NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "defaultCreditAmount" DECIMAL(65,30) DEFAULT 0.00,
    "metadata" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditScoreConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserScore" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "source" TEXT,
    "creditCalculated" DECIMAL(65,30),
    "creditAssigned" DECIMAL(65,30),
    "scoreRange" TEXT,
    "metadata" JSONB,
    "notes" TEXT,
    "tenantId" INTEGER,
    "branchId" INTEGER,
    "createdById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserScore_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserScore_userId_idx" ON "UserScore"("userId");

-- CreateIndex
CREATE INDEX "UserScore_score_idx" ON "UserScore"("score");

-- CreateIndex
CREATE INDEX "UserScore_createdAt_idx" ON "UserScore"("createdAt");

-- CreateIndex
CREATE INDEX "UserScore_tenantId_idx" ON "UserScore"("tenantId");

-- CreateIndex
CREATE INDEX "CreditTransaction_source_idx" ON "CreditTransaction"("source");

-- AddForeignKey
ALTER TABLE "UserScore" ADD CONSTRAINT "UserScore_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserScore" ADD CONSTRAINT "UserScore_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserScore" ADD CONSTRAINT "UserScore_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
