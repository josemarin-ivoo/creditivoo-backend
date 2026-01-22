-- AlterEnum
ALTER TYPE "ScreenName" ADD VALUE 'PURCHASE_SIMULATION';

-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "lastHeartbeat" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "RegisteredDeviceLog" (
    "id" SERIAL NOT NULL,
    "registeredDeviceId" INTEGER NOT NULL,
    "status" "DeviceRegisteredStatus" NOT NULL,
    "message" TEXT,
    "metadata" JSONB,
    "userId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegisteredDeviceLog_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "RegisteredDeviceLog" ADD CONSTRAINT "RegisteredDeviceLog_registeredDeviceId_fkey" FOREIGN KEY ("registeredDeviceId") REFERENCES "RegisteredDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDeviceLog" ADD CONSTRAINT "RegisteredDeviceLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
