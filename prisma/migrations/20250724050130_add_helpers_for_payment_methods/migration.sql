-- AlterTable
ALTER TABLE "PaymentMethodTenant" ADD COLUMN     "customMessage" TEXT,
ADD COLUMN     "customMessageColor" TEXT,
ADD COLUMN     "showCustomMessage" BOOLEAN DEFAULT false;
