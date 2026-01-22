/*
  Warnings:

  - You are about to drop the column `is_deleted` on the `Branch` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Brand` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Category` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `CustomRole` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Device` table. All the data in the column will be lost.
  - You are about to drop the column `is_imported` on the `Device` table. All the data in the column will be lost.
  - You are about to drop the column `model_number` on the `Device` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `DevicePrice` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `DevicePrice` table. All the data in the column will be lost.
  - You are about to drop the column `aditional_cost` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `days_between_payments` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `initial_payment` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `interest_rate` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `is_business_days` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `is_custom` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `pay_all_at_once` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `payment_count` on the `FinancingType` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Inventory` table. All the data in the column will be lost.
  - You are about to drop the column `is_imported` on the `Inventory` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `PartialPayment` table. All the data in the column will be lost.
  - You are about to drop the column `has_partial_payments` on the `Payment` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `PaymentMethodTenant` table. All the data in the column will be lost.
  - You are about to drop the column `have_units` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `is_imported` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `ProductPrice` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `ProductPrice` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `ProductUnits` table. All the data in the column will be lost.
  - You are about to drop the column `days_between_payments` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `deviceUnitId` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `initial_payment` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `installment_amount` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `paid_all_at_once` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `RegisteredDevice` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Store` table. All the data in the column will be lost.
  - You are about to drop the column `html_text` on the `SubCategory` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `SubCategory` table. All the data in the column will be lost.
  - You are about to drop the column `activeMenuItemBgColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `activeMenuItemIconBgColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `activeMenuItemIconColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `activeMenuItemTextColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `allowDownloadApk` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `allowedDevices` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `apkChecksum` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `apkUrl` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `apkVersion` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `authPageImageUrl` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `buttonColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `buttonHoverColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `buttonTextColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact1Name` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact1Number` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact1Role` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact2Name` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact2Number` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `contact2Role` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `faviconUrl` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `has_multi_branches` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `imagesKey` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `inUseDevices` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `isWhiteLabel` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `keepSameEnroll` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `lockedDeviceButtonText` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `lockedDeviceContactNumber` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `lockedDeviceImageUrl` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `lockedDeviceText` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `lockedDeviceTitle` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `logoUrl` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `mainColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `productType` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `rif` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `secondaryColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `storedEnrollData` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `subdomain` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `thirdColor` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `whiteLabelDomain` on the `Tenant` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `TermsAndConditions` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `TermsAndConditions` table. All the data in the column will be lost.
  - You are about to drop the column `documentImgPath` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `documentImgUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `hasWhatsApp` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `imagePath` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `is_branch_manager` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `is_branch_user` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `is_first_login` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `secondaryPhoneVerifiedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `Balance` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `DeviceUnits` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `LicenseAssignment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `LicensePool` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RegisteredDeviceLocationAccess` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Transaction` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `daysBetweenPayments` to the `FinancingType` table without a default value. This is not possible if the table is not empty.
  - Added the required column `initialPayment` to the `FinancingType` table without a default value. This is not possible if the table is not empty.
  - Added the required column `interestRate` to the `FinancingType` table without a default value. This is not possible if the table is not empty.
  - Added the required column `isBusinessDays` to the `FinancingType` table without a default value. This is not possible if the table is not empty.
  - Added the required column `paymentCount` to the `FinancingType` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "CreditStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'EXPIRED', 'CANCELLED', 'PENDING_APPROVAL');

-- CreateEnum
CREATE TYPE "CreditTransactionType" AS ENUM ('CREDIT_GRANTED', 'CREDIT_REDUCED', 'CREDIT_USED', 'CREDIT_PAYMENT', 'CREDIT_REFUND', 'CREDIT_ADJUSTMENT', 'CREDIT_EXPIRED', 'CREDIT_SUSPENDED', 'CREDIT_REACTIVATED');

-- CreateEnum
CREATE TYPE "FcmPlatform" AS ENUM ('ANDROID', 'IOS', 'WEB');

-- DropForeignKey
ALTER TABLE "Balance" DROP CONSTRAINT "Balance_branchId_fkey";

-- DropForeignKey
ALTER TABLE "Balance" DROP CONSTRAINT "Balance_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "Balance" DROP CONSTRAINT "Balance_userId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_branchId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_devicePriceId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_financingTypeId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_inventoryId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "DeviceUnits" DROP CONSTRAINT "DeviceUnits_userId_fkey";

-- DropForeignKey
ALTER TABLE "LicenseAssignment" DROP CONSTRAINT "LicenseAssignment_branchId_fkey";

-- DropForeignKey
ALTER TABLE "LicenseAssignment" DROP CONSTRAINT "LicenseAssignment_licensePoolId_fkey";

-- DropForeignKey
ALTER TABLE "LicenseAssignment" DROP CONSTRAINT "LicenseAssignment_purchaseId_fkey";

-- DropForeignKey
ALTER TABLE "LicenseAssignment" DROP CONSTRAINT "LicenseAssignment_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "LicensePool" DROP CONSTRAINT "LicensePool_branchId_fkey";

-- DropForeignKey
ALTER TABLE "LicensePool" DROP CONSTRAINT "LicensePool_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_deviceUnitId_fkey";

-- DropForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" DROP CONSTRAINT "RegisteredDeviceLocationAccess_registeredDeviceId_fkey";

-- DropForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" DROP CONSTRAINT "RegisteredDeviceLocationAccess_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "RegisteredDeviceLocationAccess" DROP CONSTRAINT "RegisteredDeviceLocationAccess_userId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_balanceId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_branchId_fkey";

-- DropForeignKey
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_tenantId_fkey";

-- DropIndex
DROP INDEX "Purchase_deviceUnitId_key";

-- AlterTable
ALTER TABLE "Branch" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Brand" DROP COLUMN "is_active",
DROP COLUMN "is_deleted",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "CustomRole" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Device" DROP COLUMN "is_deleted",
DROP COLUMN "is_imported",
DROP COLUMN "model_number",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "isImported" BOOLEAN DEFAULT false,
ADD COLUMN     "modelNumber" TEXT;

-- AlterTable
ALTER TABLE "DevicePrice" DROP COLUMN "is_active",
DROP COLUMN "is_deleted",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "FinancingType" DROP COLUMN "aditional_cost",
DROP COLUMN "days_between_payments",
DROP COLUMN "initial_payment",
DROP COLUMN "interest_rate",
DROP COLUMN "is_active",
DROP COLUMN "is_business_days",
DROP COLUMN "is_custom",
DROP COLUMN "is_deleted",
DROP COLUMN "pay_all_at_once",
DROP COLUMN "payment_count",
ADD COLUMN     "additionalCost" DECIMAL(65,30) DEFAULT 0.00,
ADD COLUMN     "daysBetweenPayments" INTEGER NOT NULL,
ADD COLUMN     "initialPayment" DECIMAL(65,30) NOT NULL,
ADD COLUMN     "interestRate" DECIMAL(65,30) NOT NULL,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isBusinessDays" BOOLEAN NOT NULL,
ADD COLUMN     "isCustom" BOOLEAN DEFAULT false,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "payAllAtOnce" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paymentCount" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Inventory" DROP COLUMN "is_deleted",
DROP COLUMN "is_imported",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "isImported" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "PartialPayment" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Payment" DROP COLUMN "has_partial_payments",
ADD COLUMN     "hasPartialPayments" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "PaymentMethodTenant" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "have_units",
DROP COLUMN "is_active",
DROP COLUMN "is_deleted",
DROP COLUMN "is_imported",
ADD COLUMN     "haveUnits" BOOLEAN DEFAULT true,
ADD COLUMN     "isActive" BOOLEAN DEFAULT true,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "isImported" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "ProductPrice" DROP COLUMN "is_active",
DROP COLUMN "is_deleted",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "ProductUnits" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Purchase" DROP COLUMN "days_between_payments",
DROP COLUMN "deviceUnitId",
DROP COLUMN "initial_payment",
DROP COLUMN "installment_amount",
DROP COLUMN "paid_all_at_once",
ADD COLUMN     "daysBetweenPayments" INTEGER,
ADD COLUMN     "initialPayment" DECIMAL(65,30),
ADD COLUMN     "installmentAmount" DECIMAL(65,30),
ADD COLUMN     "paidAllAtOnce" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "RegisteredDevice" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Store" DROP COLUMN "is_deleted",
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "SubCategory" DROP COLUMN "html_text",
DROP COLUMN "is_deleted",
ADD COLUMN     "htmlText" TEXT,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "Tenant" DROP COLUMN "activeMenuItemBgColor",
DROP COLUMN "activeMenuItemIconBgColor",
DROP COLUMN "activeMenuItemIconColor",
DROP COLUMN "activeMenuItemTextColor",
DROP COLUMN "address",
DROP COLUMN "allowDownloadApk",
DROP COLUMN "allowedDevices",
DROP COLUMN "apkChecksum",
DROP COLUMN "apkUrl",
DROP COLUMN "apkVersion",
DROP COLUMN "authPageImageUrl",
DROP COLUMN "buttonColor",
DROP COLUMN "buttonHoverColor",
DROP COLUMN "buttonTextColor",
DROP COLUMN "contact1Name",
DROP COLUMN "contact1Number",
DROP COLUMN "contact1Role",
DROP COLUMN "contact2Name",
DROP COLUMN "contact2Number",
DROP COLUMN "contact2Role",
DROP COLUMN "createdAt",
DROP COLUMN "faviconUrl",
DROP COLUMN "has_multi_branches",
DROP COLUMN "imagesKey",
DROP COLUMN "inUseDevices",
DROP COLUMN "isWhiteLabel",
DROP COLUMN "is_deleted",
DROP COLUMN "keepSameEnroll",
DROP COLUMN "lockedDeviceButtonText",
DROP COLUMN "lockedDeviceContactNumber",
DROP COLUMN "lockedDeviceImageUrl",
DROP COLUMN "lockedDeviceText",
DROP COLUMN "lockedDeviceTitle",
DROP COLUMN "logoUrl",
DROP COLUMN "mainColor",
DROP COLUMN "productType",
DROP COLUMN "rif",
DROP COLUMN "secondaryColor",
DROP COLUMN "storedEnrollData",
DROP COLUMN "subdomain",
DROP COLUMN "thirdColor",
DROP COLUMN "updatedAt",
DROP COLUMN "whiteLabelDomain";

-- AlterTable
ALTER TABLE "TermsAndConditions" DROP COLUMN "is_active",
DROP COLUMN "is_deleted",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "documentImgPath",
DROP COLUMN "documentImgUrl",
DROP COLUMN "hasWhatsApp",
DROP COLUMN "imagePath",
DROP COLUMN "imageUrl",
DROP COLUMN "is_branch_manager",
DROP COLUMN "is_branch_user",
DROP COLUMN "is_deleted",
DROP COLUMN "is_first_login",
DROP COLUMN "secondaryPhoneVerifiedAt",
ADD COLUMN     "isBranchManager" BOOLEAN DEFAULT false,
ADD COLUMN     "isBranchUser" BOOLEAN DEFAULT false,
ADD COLUMN     "isDeleted" BOOLEAN DEFAULT false,
ADD COLUMN     "isFirstLogin" BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE "Balance";

-- DropTable
DROP TABLE "DeviceUnits";

-- DropTable
DROP TABLE "LicenseAssignment";

-- DropTable
DROP TABLE "LicensePool";

-- DropTable
DROP TABLE "RegisteredDeviceLocationAccess";

-- DropTable
DROP TABLE "Transaction";

-- CreateTable
CREATE TABLE "KycVerification" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "verificationId" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT,
    "metadata" JSONB,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" INTEGER,
    "branchId" INTEGER,

    CONSTRAINT "KycVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditConfig" (
    "id" SERIAL NOT NULL,
    "tenantId" INTEGER NOT NULL,
    "defaultCreditLimit" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "maxCreditLimit" DECIMAL(65,30),
    "minCreditLimit" DECIMAL(65,30) DEFAULT 0.00,
    "isCreditEnabled" BOOLEAN NOT NULL DEFAULT true,
    "requiresKycVerification" BOOLEAN NOT NULL DEFAULT false,
    "autoApproveCredit" BOOLEAN NOT NULL DEFAULT false,
    "interestRate" DECIMAL(65,30) DEFAULT 0.00,
    "latePaymentFee" DECIMAL(65,30) DEFAULT 0.00,
    "gracePeriodDays" INTEGER DEFAULT 0,
    "creditTermDays" INTEGER,
    "maxCreditTermDays" INTEGER,
    "minimumPaymentPercentage" DECIMAL(65,30) DEFAULT 0.00,
    "metadata" JSONB,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserCredit" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "creditLimit" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "creditUsed" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "creditAvailable" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "status" "CreditStatus" NOT NULL DEFAULT 'ACTIVE',
    "approvedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "nextPaymentDate" TIMESTAMP(3),
    "totalOverdueAmount" DECIMAL(65,30) NOT NULL DEFAULT 0.00,
    "daysOverdue" INTEGER DEFAULT 0,
    "approvedBy" INTEGER,
    "approvalNotes" TEXT,
    "tenantId" INTEGER,
    "branchId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCredit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditTransaction" (
    "id" SERIAL NOT NULL,
    "userCreditId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "type" "CreditTransactionType" NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "balanceBefore" DECIMAL(65,30) NOT NULL,
    "balanceAfter" DECIMAL(65,30) NOT NULL,
    "purchaseId" INTEGER,
    "paymentId" INTEGER,
    "description" TEXT,
    "reference" TEXT,
    "metadata" JSONB,
    "tenantId" INTEGER,
    "branchId" INTEGER,
    "createdById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserFcmToken" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "token" TEXT NOT NULL,
    "platform" "FcmPlatform" NOT NULL DEFAULT 'ANDROID',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deviceId" TEXT,
    "appVersion" TEXT,
    "lastUsedAt" TIMESTAMP(3),
    "registeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "registeredDeviceId" INTEGER,
    "tenantId" INTEGER,
    "branchId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserFcmToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KycVerification_userId_key" ON "KycVerification"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "KycVerification_verificationId_key" ON "KycVerification"("verificationId");

-- CreateIndex
CREATE INDEX "KycVerification_verificationId_idx" ON "KycVerification"("verificationId");

-- CreateIndex
CREATE INDEX "KycVerification_isVerified_idx" ON "KycVerification"("isVerified");

-- CreateIndex
CREATE UNIQUE INDEX "CreditConfig_tenantId_key" ON "CreditConfig"("tenantId");

-- CreateIndex
CREATE INDEX "CreditConfig_tenantId_idx" ON "CreditConfig"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCredit_userId_key" ON "UserCredit"("userId");

-- CreateIndex
CREATE INDEX "UserCredit_userId_idx" ON "UserCredit"("userId");

-- CreateIndex
CREATE INDEX "UserCredit_status_idx" ON "UserCredit"("status");

-- CreateIndex
CREATE INDEX "UserCredit_tenantId_idx" ON "UserCredit"("tenantId");

-- CreateIndex
CREATE INDEX "CreditTransaction_userCreditId_idx" ON "CreditTransaction"("userCreditId");

-- CreateIndex
CREATE INDEX "CreditTransaction_userId_idx" ON "CreditTransaction"("userId");

-- CreateIndex
CREATE INDEX "CreditTransaction_type_idx" ON "CreditTransaction"("type");

-- CreateIndex
CREATE INDEX "CreditTransaction_purchaseId_idx" ON "CreditTransaction"("purchaseId");

-- CreateIndex
CREATE INDEX "CreditTransaction_paymentId_idx" ON "CreditTransaction"("paymentId");

-- CreateIndex
CREATE INDEX "CreditTransaction_createdAt_idx" ON "CreditTransaction"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserFcmToken_token_key" ON "UserFcmToken"("token");

-- CreateIndex
CREATE INDEX "UserFcmToken_userId_idx" ON "UserFcmToken"("userId");

-- CreateIndex
CREATE INDEX "UserFcmToken_token_idx" ON "UserFcmToken"("token");

-- CreateIndex
CREATE INDEX "UserFcmToken_isActive_idx" ON "UserFcmToken"("isActive");

-- CreateIndex
CREATE INDEX "UserFcmToken_platform_idx" ON "UserFcmToken"("platform");

-- CreateIndex
CREATE INDEX "UserFcmToken_registeredDeviceId_idx" ON "UserFcmToken"("registeredDeviceId");

-- AddForeignKey
ALTER TABLE "KycVerification" ADD CONSTRAINT "KycVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycVerification" ADD CONSTRAINT "KycVerification_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KycVerification" ADD CONSTRAINT "KycVerification_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditConfig" ADD CONSTRAINT "CreditConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCredit" ADD CONSTRAINT "UserCredit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCredit" ADD CONSTRAINT "UserCredit_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserCredit" ADD CONSTRAINT "UserCredit_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_userCreditId_fkey" FOREIGN KEY ("userCreditId") REFERENCES "UserCredit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditTransaction" ADD CONSTRAINT "CreditTransaction_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFcmToken" ADD CONSTRAINT "UserFcmToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFcmToken" ADD CONSTRAINT "UserFcmToken_registeredDeviceId_fkey" FOREIGN KEY ("registeredDeviceId") REFERENCES "RegisteredDevice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFcmToken" ADD CONSTRAINT "UserFcmToken_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFcmToken" ADD CONSTRAINT "UserFcmToken_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
