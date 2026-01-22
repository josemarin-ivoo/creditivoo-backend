-- CreateTable
CREATE TABLE "DevicePrice" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "description" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DevicePrice_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "DevicePrice" ADD CONSTRAINT "DevicePrice_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;
