-- AlterTable
ALTER TABLE "User" ADD COLUMN     "hasWhatsApp" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "secondaryPhone" TEXT,
ALTER COLUMN "phone" DROP NOT NULL;
