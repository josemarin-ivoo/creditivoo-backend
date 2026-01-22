-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "currentState" TEXT;

-- CreateTable
CREATE TABLE "RegisteredDeviceLocationAccess" (
    "id" SERIAL NOT NULL,
    "registeredDeviceId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,

    CONSTRAINT "RegisteredDeviceLocationAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RegisteredDeviceLocationAccess_registeredDeviceId_userId_key" ON "RegisteredDeviceLocationAccess"("registeredDeviceId", "userId");

-- AddForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" ADD CONSTRAINT "RegisteredDeviceLocationAccess_registeredDeviceId_fkey" FOREIGN KEY ("registeredDeviceId") REFERENCES "RegisteredDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" ADD CONSTRAINT "RegisteredDeviceLocationAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" ADD CONSTRAINT "RegisteredDeviceLocationAccess_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
