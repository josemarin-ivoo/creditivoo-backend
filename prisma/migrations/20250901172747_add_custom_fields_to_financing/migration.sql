-- AlterTable
ALTER TABLE "FinancingType" ADD COLUMN     "initialAmount" DECIMAL(65,30),
ADD COLUMN     "sellerId" INTEGER,
ADD COLUMN     "sellerLastName" TEXT,
ADD COLUMN     "sellerName" TEXT,
ADD COLUMN     "totalAmount" DECIMAL(65,30);
