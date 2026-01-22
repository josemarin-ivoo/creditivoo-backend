-- CreateEnum
CREATE TYPE "DeviceRegisteredStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'LOCKED', 'UNREGISTERED');

-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "lastConnectedAt" TIMESTAMP(3),
ADD COLUMN     "status" "DeviceRegisteredStatus" NOT NULL DEFAULT 'UNREGISTERED',
ADD COLUMN     "unlockCode" TEXT;
