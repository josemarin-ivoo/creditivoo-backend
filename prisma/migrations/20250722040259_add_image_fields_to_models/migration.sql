-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "imagePath" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "imagePath" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "Upload" ADD COLUMN     "brandId" INTEGER;

-- AddForeignKey
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;
