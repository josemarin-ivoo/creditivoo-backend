-- CreateTable
CREATE TABLE "BankIntegrationData" (
    "id" SERIAL NOT NULL,
    "tenantId" INTEGER NOT NULL,
    "bankToken" TEXT,
    "bankTokenUri" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankIntegrationData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BankIntegrationData_tenantId_key" ON "BankIntegrationData"("tenantId");

-- AddForeignKey
ALTER TABLE "BankIntegrationData" ADD CONSTRAINT "BankIntegrationData_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
