-- CreateEnum
CREATE TYPE "InventoryStatus" AS ENUM ('IN_STOCK', 'SOLD', 'RESERVED', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('AVAILABLE', 'NOT_AVAILABLE', 'PENDING');

-- CreateTable
CREATE TABLE "DeviceUnits" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "imei" TEXT,
    "androidId" TEXT,
    "serialNumber" TEXT,
    "status" "InventoryStatus" NOT NULL DEFAULT 'IN_STOCK',
    "availability" "Status" NOT NULL DEFAULT 'AVAILABLE',
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeviceUnits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DeviceUnits_imei_key" ON "DeviceUnits"("imei");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceUnits_androidId_key" ON "DeviceUnits"("androidId");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceUnits_serialNumber_key" ON "DeviceUnits"("serialNumber");

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
