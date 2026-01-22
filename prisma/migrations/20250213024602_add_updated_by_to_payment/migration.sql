-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "updatedByDate" TIMESTAMP(3),
ADD COLUMN     "updatedById" INTEGER;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
