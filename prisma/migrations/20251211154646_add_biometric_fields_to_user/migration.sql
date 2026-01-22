-- AlterTable
ALTER TABLE "User" ADD COLUMN     "enableBiometricCheck" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "enableFaceIdCheck" BOOLEAN NOT NULL DEFAULT false;
