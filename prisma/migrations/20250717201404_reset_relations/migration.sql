/*
  Warnings:

  - You are about to drop the `_BranchToBrand` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_BranchToCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_BranchToSubCategory` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_BranchToBrand" DROP CONSTRAINT "_BranchToBrand_A_fkey";

-- DropForeignKey
ALTER TABLE "_BranchToBrand" DROP CONSTRAINT "_BranchToBrand_B_fkey";

-- DropForeignKey
ALTER TABLE "_BranchToCategory" DROP CONSTRAINT "_BranchToCategory_A_fkey";

-- DropForeignKey
ALTER TABLE "_BranchToCategory" DROP CONSTRAINT "_BranchToCategory_B_fkey";

-- DropForeignKey
ALTER TABLE "_BranchToSubCategory" DROP CONSTRAINT "_BranchToSubCategory_A_fkey";

-- DropForeignKey
ALTER TABLE "_BranchToSubCategory" DROP CONSTRAINT "_BranchToSubCategory_B_fkey";

-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "SubCategory" ADD COLUMN     "branchId" INTEGER;

-- DropTable
DROP TABLE "_BranchToBrand";

-- DropTable
DROP TABLE "_BranchToCategory";

-- DropTable
DROP TABLE "_BranchToSubCategory";

-- AddForeignKey
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
