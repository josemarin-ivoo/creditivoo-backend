/*
  Warnings:

  - Added the required column `amountInBs` to the `MobilePayment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "MobilePayment" ADD COLUMN     "amountInBs" DECIMAL(65,30) NOT NULL;
