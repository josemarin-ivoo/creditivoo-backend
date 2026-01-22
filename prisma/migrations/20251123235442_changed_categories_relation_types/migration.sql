/*
  Warnings:

  - You are about to drop the `_CategoryToSubCategory` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_CategoryToSubCategory" DROP CONSTRAINT "_CategoryToSubCategory_A_fkey";

-- DropForeignKey
ALTER TABLE "_CategoryToSubCategory" DROP CONSTRAINT "_CategoryToSubCategory_B_fkey";

-- AlterTable
ALTER TABLE "SubCategory" ADD COLUMN     "categoryId" INTEGER;

-- DropTable
DROP TABLE "_CategoryToSubCategory";

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
