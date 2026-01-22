

-- AlterTable
ALTER TABLE "PaymentMethodTenant" ADD COLUMN     "allowSwapCurrency" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "defaultCurrency" "Currency" NOT NULL DEFAULT 'USD';

-- AlterTable
ALTER TABLE "PaymentOwnerField" ADD COLUMN     "type" TEXT;
