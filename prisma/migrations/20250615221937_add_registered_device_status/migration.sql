-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DeviceRegisteredStatus" ADD VALUE 'DEPROVISIONED_BY_ADMIN';
ALTER TYPE "DeviceRegisteredStatus" ADD VALUE 'COMPLETED';

-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "is_deleted" BOOLEAN DEFAULT false;
