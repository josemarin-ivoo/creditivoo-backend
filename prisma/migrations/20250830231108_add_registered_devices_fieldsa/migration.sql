-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "frpEmails" TEXT,
ADD COLUMN     "frpEnabled" BOOLEAN DEFAULT false;
