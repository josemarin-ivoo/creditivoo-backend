-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "imagePath" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "imagesKey" TEXT;
