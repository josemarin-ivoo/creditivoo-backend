-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "days_between_payments" INTEGER,
ADD COLUMN     "initial_payment" DECIMAL(65,30),
ADD COLUMN     "installment_amount" DECIMAL(65,30);
