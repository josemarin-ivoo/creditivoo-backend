-- DropForeignKey
ALTER TABLE "Purchase" DROP CONSTRAINT "Purchase_financingTypeId_fkey";

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_financingTypeId_fkey" FOREIGN KEY ("financingTypeId") REFERENCES "FinancingType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
