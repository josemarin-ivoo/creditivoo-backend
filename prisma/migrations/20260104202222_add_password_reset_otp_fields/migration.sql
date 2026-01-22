-- AlterTable
ALTER TABLE "OtpVerification" ADD COLUMN     "passwordResetOtpAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "passwordResetOtpCode" TEXT,
ADD COLUMN     "passwordResetOtpExpiresAt" TIMESTAMP(3),
ADD COLUMN     "passwordResetOtpSentAt" TIMESTAMP(3),
ADD COLUMN     "passwordResetOtpVerifiedAt" TIMESTAMP(3);
