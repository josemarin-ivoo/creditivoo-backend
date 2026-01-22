/*
  Warnings:

  - A unique constraint covering the columns `[androidId]` on the table `RegisteredDevice` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[registrationToken]` on the table `RegisteredDevice` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "appVersion" TEXT,
ADD COLUMN     "fcmToken" TEXT,
ADD COLUMN     "isDeviceOwner" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "registrationToken" TEXT,
ADD COLUMN     "usedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "RegisteredDevice_androidId_key" ON "RegisteredDevice"("androidId");

-- CreateIndex
CREATE UNIQUE INDEX "RegisteredDevice_registrationToken_key" ON "RegisteredDevice"("registrationToken");
