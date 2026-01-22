-- AlterTable
ALTER TABLE "User" ADD COLUMN     "profilePictureS3Key" TEXT,
ADD COLUMN     "profilePictureUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "profilePictureUrl" TEXT;
