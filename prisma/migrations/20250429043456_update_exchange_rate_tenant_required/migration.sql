-- DropIndex
DROP INDEX "ExchangeRate_currency_source_key";

-- AlterTable
ALTER TABLE "ExchangeRate" ADD COLUMN     "userId" INTEGER;

-- AddForeignKey
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
