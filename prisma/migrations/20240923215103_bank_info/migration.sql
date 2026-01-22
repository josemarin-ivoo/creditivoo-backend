-- CreateTable
CREATE TABLE "StoreBankInfo" (
    "id" SERIAL NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "rif" TEXT NOT NULL,
    "bankId" INTEGER NOT NULL,

    CONSTRAINT "StoreBankInfo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bank" (
    "id" SERIAL NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "Bank_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoreBankInfo_bankId_key" ON "StoreBankInfo"("bankId");

-- CreateIndex
CREATE UNIQUE INDEX "Bank_value_key" ON "Bank"("value");

-- AddForeignKey
ALTER TABLE "StoreBankInfo" ADD CONSTRAINT "StoreBankInfo_bankId_fkey" FOREIGN KEY ("bankId") REFERENCES "Bank"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
