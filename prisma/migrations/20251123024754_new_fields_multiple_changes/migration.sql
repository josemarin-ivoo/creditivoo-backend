/*
  Warnings:

  - You are about to drop the column `userCreditId` on the `CreditTransaction` table. All the data in the column will be lost.
  - You are about to drop the `UserCredit` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('DRAFT', 'REGISTERED');

-- CreateEnum
CREATE TYPE "PenaltyRuleType" AS ENUM ('LATE_PAYMENT', 'MISSED_PAYMENT', 'PARTIAL_PAYMENT', 'OVERDUE_PAYMENT', 'CUSTOM');

-- CreateEnum
CREATE TYPE "PenaltyCalculationMethod" AS ENUM ('PERCENTAGE', 'FIXED', 'COMPOUND', 'DAILY');

-- CreateEnum
CREATE TYPE "PenaltyApplicationStatus" AS ENUM ('PENDING', 'APPLIED', 'WAIVED', 'CANCELLED');

-- DropForeignKey
ALTER TABLE "CreditTransaction" DROP CONSTRAINT "CreditTransaction_userCreditId_fkey";

-- DropForeignKey
ALTER TABLE "UserCredit" DROP CONSTRAINT "UserCredit_branchId_fkey";

-- DropForeignKey
ALTER TABLE "UserCredit" DROP CONSTRAINT "UserCredit_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "UserCredit" DROP CONSTRAINT "UserCredit_userId_fkey";

-- DropIndex
DROP INDEX "CreditTransaction_userCreditId_idx";

-- AlterTable
ALTER TABLE "CreditTransaction" DROP COLUMN "userCreditId";

-- AlterTable
ALTER TABLE "KycVerification" ADD COLUMN     "verificationData" JSONB;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "status" "UserStatus" NOT NULL DEFAULT 'DRAFT',
ALTER COLUMN "name" DROP NOT NULL,
ALTER COLUMN "lastname" DROP NOT NULL,
ALTER COLUMN "password" DROP NOT NULL,
ALTER COLUMN "username" DROP NOT NULL,
ALTER COLUMN "dob" DROP NOT NULL,
ALTER COLUMN "document" DROP NOT NULL,
ALTER COLUMN "roleId" DROP NOT NULL;

-- DropTable
DROP TABLE "UserCredit";

-- CreateTable
CREATE TABLE "OtpVerification" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "smsOtpCode" TEXT,
    "smsOtpExpiresAt" TIMESTAMP(3),
    "smsOtpAttempts" INTEGER NOT NULL DEFAULT 0,
    "smsOtpSentAt" TIMESTAMP(3),
    "smsOtpVerifiedAt" TIMESTAMP(3),
    "emailOtpCode" TEXT,
    "emailOtpExpiresAt" TIMESTAMP(3),
    "emailOtpAttempts" INTEGER NOT NULL DEFAULT 0,
    "emailOtpSentAt" TIMESTAMP(3),
    "emailOtpVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OtpVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PenaltyConfig" (
    "id" SERIAL NOT NULL,
    "tenantId" INTEGER NOT NULL,
    "isPenaltiesEnabled" BOOLEAN NOT NULL DEFAULT true,
    "defaultGracePeriodDays" INTEGER DEFAULT 0,
    "maxPenaltyPercentage" DECIMAL(65,30),
    "defaultCalculationMethod" "PenaltyCalculationMethod" NOT NULL DEFAULT 'PERCENTAGE',
    "metadata" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PenaltyConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PenaltyRule" (
    "id" SERIAL NOT NULL,
    "tenantId" INTEGER,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "ruleType" "PenaltyRuleType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "triggerDays" INTEGER NOT NULL,
    "minAmount" DECIMAL(65,30),
    "maxAmount" DECIMAL(65,30),
    "calculationType" "PenaltyCalculationMethod" NOT NULL,
    "penaltyAmount" DECIMAL(65,30) NOT NULL,
    "maxPenaltyAmount" DECIMAL(65,30),
    "gracePeriodDays" INTEGER,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "conditions" JSONB,
    "branchId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PenaltyRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PenaltyApplication" (
    "id" SERIAL NOT NULL,
    "paymentId" INTEGER NOT NULL,
    "penaltyRuleId" INTEGER,
    "penaltyAmount" DECIMAL(65,30) NOT NULL,
    "daysLate" INTEGER NOT NULL,
    "originalAmount" DECIMAL(65,30) NOT NULL,
    "calculationType" "PenaltyCalculationMethod" NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appliedAt" TIMESTAMP(3),
    "status" "PenaltyApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "waivedAt" TIMESTAMP(3),
    "waivedBy" INTEGER,
    "waiverReason" TEXT,
    "tenantId" INTEGER,
    "branchId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PenaltyApplication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OtpVerification_userId_key" ON "OtpVerification"("userId");

-- CreateIndex
CREATE INDEX "OtpVerification_userId_idx" ON "OtpVerification"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PenaltyConfig_tenantId_key" ON "PenaltyConfig"("tenantId");

-- CreateIndex
CREATE INDEX "PenaltyConfig_tenantId_idx" ON "PenaltyConfig"("tenantId");

-- CreateIndex
CREATE INDEX "PenaltyRule_tenantId_idx" ON "PenaltyRule"("tenantId");

-- CreateIndex
CREATE INDEX "PenaltyRule_ruleType_idx" ON "PenaltyRule"("ruleType");

-- CreateIndex
CREATE INDEX "PenaltyRule_isActive_idx" ON "PenaltyRule"("isActive");

-- CreateIndex
CREATE INDEX "PenaltyRule_priority_idx" ON "PenaltyRule"("priority");

-- CreateIndex
CREATE INDEX "PenaltyApplication_paymentId_idx" ON "PenaltyApplication"("paymentId");

-- CreateIndex
CREATE INDEX "PenaltyApplication_penaltyRuleId_idx" ON "PenaltyApplication"("penaltyRuleId");

-- CreateIndex
CREATE INDEX "PenaltyApplication_status_idx" ON "PenaltyApplication"("status");

-- CreateIndex
CREATE INDEX "PenaltyApplication_calculatedAt_idx" ON "PenaltyApplication"("calculatedAt");

-- CreateIndex
CREATE INDEX "User_status_idx" ON "User"("status");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- AddForeignKey
ALTER TABLE "OtpVerification" ADD CONSTRAINT "OtpVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyConfig" ADD CONSTRAINT "PenaltyConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyRule" ADD CONSTRAINT "PenaltyRule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyRule" ADD CONSTRAINT "PenaltyRule_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyApplication" ADD CONSTRAINT "PenaltyApplication_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyApplication" ADD CONSTRAINT "PenaltyApplication_penaltyRuleId_fkey" FOREIGN KEY ("penaltyRuleId") REFERENCES "PenaltyRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyApplication" ADD CONSTRAINT "PenaltyApplication_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenaltyApplication" ADD CONSTRAINT "PenaltyApplication_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
