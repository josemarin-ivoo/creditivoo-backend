/*
  Warnings:

  - A unique constraint covering the columns `[token]` on the table `RegisteredDevice` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "token" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "RegisteredDevice_token_key" ON "RegisteredDevice"("token");
