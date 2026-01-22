-- AlterTable
ALTER TABLE "KycVerification" ADD COLUMN     "documentBackS3Key" TEXT,
ADD COLUMN     "documentBackUploadedAt" TIMESTAMP(3),
ADD COLUMN     "documentBackUrl" TEXT,
ADD COLUMN     "documentFrontS3Key" TEXT,
ADD COLUMN     "documentFrontUploadedAt" TIMESTAMP(3),
ADD COLUMN     "documentFrontUrl" TEXT,
ADD COLUMN     "faceMatchId" TEXT,
ADD COLUMN     "faceMatchResult" JSONB,
ADD COLUMN     "idVerificationId" TEXT,
ADD COLUMN     "idVerificationResult" JSONB,
ADD COLUMN     "selfieS3Key" TEXT,
ADD COLUMN     "selfieUploadedAt" TIMESTAMP(3),
ADD COLUMN     "selfieUrl" TEXT,
ADD COLUMN     "uploadStatus" TEXT DEFAULT 'pending',
ALTER COLUMN "verificationId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "KycVerification_uploadStatus_idx" ON "KycVerification"("uploadStatus");
