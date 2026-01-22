/*
  Warnings:

  - You are about to drop the column `createdAt` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `release_date` on the `Device` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `Brand` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[model_number]` on the table `Device` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `status` on the `Device` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "Brand" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ALTER COLUMN "description" DROP DEFAULT,
ALTER COLUMN "is_active" DROP DEFAULT;

-- AlterTable
ALTER TABLE "Device" DROP COLUMN "release_date",
DROP COLUMN "status",
ADD COLUMN     "status" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Device_model_number_key" ON "Device"("model_number");
