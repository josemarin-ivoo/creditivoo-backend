-- CreateEnum
CREATE TYPE "ScreenName" AS ENUM ('HOME', 'TENANTS', 'ADD_TENANT', 'LICENSES', 'ADD_LICENSE', 'TENANT_LICENSE', 'ADD_TENANT_LICENSE', 'BRANDS', 'ADD_BRAND', 'DEVICES', 'ADD_DEVICE', 'INVENTORY', 'ADD_INVENTORY', 'PURCHASE', 'ADD_PURCHASE', 'PAYMENT_METHODS', 'ADD_PAYMENT_METHOD', 'PAYMENTS', 'FINANCING', 'ADD_FINANCING', 'EXCHANGE_RATE', 'CLIENTS', 'USERS', 'ADD_ADMIN');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "customRoleId" INTEGER;

-- CreateTable
CREATE TABLE "CustomRole" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "tenantId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessControl" (
    "id" SERIAL NOT NULL,
    "screenName" "ScreenName" NOT NULL,
    "permissionId" INTEGER NOT NULL,
    "customRoleId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccessControl_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" SERIAL NOT NULL,
    "view" BOOLEAN NOT NULL DEFAULT false,
    "create" BOOLEAN NOT NULL DEFAULT false,
    "edit" BOOLEAN NOT NULL DEFAULT false,
    "delete" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomRole_name_tenantId_key" ON "CustomRole"("name", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "AccessControl_permissionId_key" ON "AccessControl"("permissionId");

-- CreateIndex
CREATE INDEX "AccessControl_customRoleId_idx" ON "AccessControl"("customRoleId");

-- CreateIndex
CREATE UNIQUE INDEX "AccessControl_customRoleId_screenName_key" ON "AccessControl"("customRoleId", "screenName");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_customRoleId_fkey" FOREIGN KEY ("customRoleId") REFERENCES "CustomRole"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomRole" ADD CONSTRAINT "CustomRole_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessControl" ADD CONSTRAINT "AccessControl_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessControl" ADD CONSTRAINT "AccessControl_customRoleId_fkey" FOREIGN KEY ("customRoleId") REFERENCES "CustomRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;
