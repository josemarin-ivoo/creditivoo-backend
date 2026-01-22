-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "termsAccepted" BOOLEAN DEFAULT false,
ADD COLUMN     "termsAndConditionsId" INTEGER;

-- AddForeignKey
ALTER TABLE "Purchase" ADD CONSTRAINT "Purchase_termsAndConditionsId_fkey" FOREIGN KEY ("termsAndConditionsId") REFERENCES "TermsAndConditions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
