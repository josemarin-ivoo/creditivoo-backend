-- DropIndex
DROP INDEX "Branch_name_tenantId_key";

-- DropIndex
DROP INDEX "CustomRole_name_tenantId_key";

-- AlterTable
ALTER TABLE "Balance" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Bank" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Brand" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "CustomRole" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "DeviceUnits" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "ExchangeRate" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "FileUpload" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "FinancingType" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Inventory" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "LicenseAssignment" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "LicensePool" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "MobilePayment" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentMethodTenant" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentOwnerData" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentOwnerField" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "PaymentReference" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "ProductDeviceImport" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "ProductUnits" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "RegisteredDevice" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "StoreBankInfo" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "SubCategory" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "TermsAndConditions" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "Upload" ADD COLUMN     "branchId" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "is_branch_user" BOOLEAN DEFAULT false;

-- CreateTable
CREATE TABLE "_BranchToUser" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "_BranchToUser_AB_unique" ON "_BranchToUser"("A", "B");

-- CreateIndex
CREATE INDEX "_BranchToUser_B_index" ON "_BranchToUser"("B");

-- AddForeignKey
ALTER TABLE "LicensePool" ADD CONSTRAINT "LicensePool_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LicenseAssignment" ADD CONSTRAINT "LicenseAssignment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceUnits" ADD CONSTRAINT "DeviceUnits_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductUnits" ADD CONSTRAINT "ProductUnits_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegisteredDevice" ADD CONSTRAINT "RegisteredDevice_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancingType" ADD CONSTRAINT "FinancingType_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomRole" ADD CONSTRAINT "CustomRole_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MobilePayment" ADD CONSTRAINT "MobilePayment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Balance" ADD CONSTRAINT "Balance_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubCategory" ADD CONSTRAINT "SubCategory_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductDeviceImport" ADD CONSTRAINT "ProductDeviceImport_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreBankInfo" ADD CONSTRAINT "StoreBankInfo_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bank" ADD CONSTRAINT "Bank_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMethodTenant" ADD CONSTRAINT "PaymentMethodTenant_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentReference" ADD CONSTRAINT "PaymentReference_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOwnerData" ADD CONSTRAINT "PaymentOwnerData_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentOwnerField" ADD CONSTRAINT "PaymentOwnerField_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileUpload" ADD CONSTRAINT "FileUpload_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TermsAndConditions" ADD CONSTRAINT "TermsAndConditions_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToUser" ADD CONSTRAINT "_BranchToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_BranchToUser" ADD CONSTRAINT "_BranchToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
