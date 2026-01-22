/*
  Warnings:

  - You are about to drop the column `cost` on the `Inventory` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Inventory" DROP COLUMN "cost",
ADD COLUMN     "unitCost" DECIMAL(65,30) DEFAULT 0.00;
