-- CreateTable
CREATE TABLE "FinancingType" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "payment_count" INTEGER NOT NULL,
    "interest_rate" DECIMAL(65,30) NOT NULL,
    "initial_payment" DECIMAL(65,30) NOT NULL,
    "is_business_days" BOOLEAN NOT NULL,
    "days_between_payments" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "FinancingType_pkey" PRIMARY KEY ("id")
);
