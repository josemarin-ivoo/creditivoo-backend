/*
  Warnings:

  - The primary key for the `_FinancingTypeToPlanGroup` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - A unique constraint covering the columns `[A,B]` on the table `_FinancingTypeToPlanGroup` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "ScreenName" ADD VALUE 'PLAN_GROUP';

-- AlterTable
ALTER TABLE "_FinancingTypeToPlanGroup" DROP CONSTRAINT "_FinancingTypeToPlanGroup_AB_pkey";

-- CreateIndex
CREATE UNIQUE INDEX "_FinancingTypeToPlanGroup_AB_unique" ON "_FinancingTypeToPlanGroup"("A", "B");
