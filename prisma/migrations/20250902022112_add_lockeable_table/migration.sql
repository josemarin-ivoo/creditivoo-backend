-- CreateTable
CREATE TABLE "LockeableRegisteredDevice" (
    "id" SERIAL NOT NULL,
    "registeredDeviceId" INTEGER NOT NULL,
    "lockDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LockeableRegisteredDevice_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LockeableRegisteredDevice" ADD CONSTRAINT "LockeableRegisteredDevice_registeredDeviceId_fkey" FOREIGN KEY ("registeredDeviceId") REFERENCES "RegisteredDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
