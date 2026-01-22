/*
  Warnings:

  - You are about to drop the column `imagePath` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `imagePath` on the `Category` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `Category` table. All the data in the column will be lost.
  - You are about to drop the column `imagePath` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `brandId` on the `Upload` table. All the data in the column will be lost.
  - Added the required column `resourceType` to the `Upload` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "UploadResourceType" AS ENUM ('PRODUCT', 'CATEGORY', 'BRAND', 'SUB_CATEGORY');

-- DropForeignKey
ALTER TABLE "Upload" DROP CONSTRAINT "Upload_brandId_fkey";

-- AlterTable
ALTER TABLE "Brand" DROP COLUMN "imagePath",
DROP COLUMN "imageUrl";

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "imagePath",
DROP COLUMN "imageUrl";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "imagePath",
DROP COLUMN "imageUrl";

-- AlterTable
ALTER TABLE "Upload" DROP COLUMN "brandId",
ADD COLUMN     "resourceId" INTEGER,
ADD COLUMN     "resourceType" "UploadResourceType" NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "imagePath" TEXT,
ADD COLUMN     "imageUrl" TEXT;
