/*
  Warnings:

  - You are about to drop the column `branchId` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `branchId` on the `Category` table. All the data in the column will be lost.
  - You are about to drop the column `branchId` on the `SubCategory` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Brand" DROP CONSTRAINT "Brand_branchId_fkey";

-- DropForeignKey
ALTER TABLE "Category" DROP CONSTRAINT "Category_branchId_fkey";

-- DropForeignKey
ALTER TABLE "SubCategory" DROP CONSTRAINT "SubCategory_branchId_fkey";

-- AlterTable
ALTER TABLE "Brand" DROP COLUMN "branchId";

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "branchId";

-- AlterTable
ALTER TABLE "SubCategory" DROP COLUMN "branchId";

-- CreateTable
CREATE TABLE "_BranchToBrand" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "_BranchToCategory" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "_BranchToSubCategory" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_BranchToBrand_AB_unique" ON "_BranchToBrand"("A", "B");

-- CreateIndex
CREATE INDEX "_BranchToBrand_B_index" ON "_BranchToBrand"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_BranchToCategory_AB_unique" ON "_BranchToCategory"("A", "B");

-- CreateIndex
CREATE INDEX "_BranchToCategory_B_index" ON "_BranchToCategory"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_BranchToSubCategory_AB_unique" ON "_BranchToSubCategory"("A", "B");

-- CreateIndex
CREATE INDEX "_BranchToSubCategory_B_index" ON "_BranchToSubCategory"("B");

-- AddForeignKey
ALTER TABLE "_BranchToBrand" ADD CONSTRAINT "_BranchToBrand_A_fkey" FOREIGN KEY ("A") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToBrand" ADD CONSTRAINT "_BranchToBrand_B_fkey" FOREIGN KEY ("B") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToCategory" ADD CONSTRAINT "_BranchToCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToCategory" ADD CONSTRAINT "_BranchToCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToSubCategory" ADD CONSTRAINT "_BranchToSubCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToSubCategory" ADD CONSTRAINT "_BranchToSubCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "SubCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
