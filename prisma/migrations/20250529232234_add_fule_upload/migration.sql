-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "faviconUrl" TEXT,
ADD COLUMN     "isWhiteLabel" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "mainColor" TEXT DEFAULT '#000000',
ADD COLUMN     "secondaryColor" TEXT DEFAULT '#FFFFFF',
ADD COLUMN     "thirdColor" TEXT DEFAULT '#CCCCCC',
ADD COLUMN     "whiteLabelDomain" TEXT;

-- CreateTable
CREATE TABLE "FileUpload" (
    "id" SERIAL NOT NULL,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mimetype" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "metadata" JSONB,
    "entityType" TEXT NOT NULL,
    "entityId" INTEGER,
    "tenantId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FileUpload_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FileUpload_entityType_entityId_idx" ON "FileUpload"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "FileUpload_tenantId_idx" ON "FileUpload"("tenantId");

-- AddForeignKey
ALTER TABLE "FileUpload" ADD CONSTRAINT "FileUpload_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
