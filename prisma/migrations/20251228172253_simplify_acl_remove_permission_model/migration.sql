/*
  Warnings:

  - You are about to drop the column `permissionId` on the `AccessControl` table. All the data in the column will be lost.
  - You are about to drop the `Permission` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[customRoleId,screenName]` on the table `AccessControl` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ScreenName" ADD VALUE 'ADD_PLAN_GROUP';
ALTER TYPE "ScreenName" ADD VALUE 'EDIT_PLAN_GROUP';

-- DropForeignKey
ALTER TABLE "AccessControl" DROP CONSTRAINT "AccessControl_permissionId_fkey";

-- DropIndex
DROP INDEX "AccessControl_permissionId_key";

-- AlterTable
ALTER TABLE "AccessControl" DROP COLUMN "permissionId",
ADD COLUMN     "actions" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropTable
DROP TABLE "Permission";

-- CreateIndex
CREATE UNIQUE INDEX "AccessControl_customRoleId_screenName_key" ON "AccessControl"("customRoleId", "screenName");
