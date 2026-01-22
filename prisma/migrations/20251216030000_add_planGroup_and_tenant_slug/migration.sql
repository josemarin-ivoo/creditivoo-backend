-- AlterTable: Add slug column to Tenant
ALTER TABLE "Tenant" ADD COLUMN "slug" TEXT;

-- Generate slugs for existing tenants from name
UPDATE "Tenant"
SET "slug" = lower(regexp_replace(regexp_replace(trim("name"), '[^a-zA-Z0-9]+', '-', 'g'), '^-+|-+$', '', 'g'))
WHERE "slug" IS NULL;

-- Handle duplicates by appending ID
UPDATE "Tenant" t1
SET "slug" = t1."slug" || '-' || t1."id"::text
WHERE EXISTS (
  SELECT 1 FROM "Tenant" t2
  WHERE t2."id" < t1."id" AND t2."slug" = t1."slug"
);

-- Make slug NOT NULL and add unique constraint
ALTER TABLE "Tenant" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateTable: PlanGroup
CREATE TABLE "PlanGroup" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isDeleted" BOOLEAN DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Many-to-many relation between FinancingType and PlanGroup
CREATE TABLE "_FinancingTypeToPlanGroup" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_FinancingTypeToPlanGroup_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_FinancingTypeToPlanGroup_B_index" ON "_FinancingTypeToPlanGroup"("B");

-- AddForeignKey
ALTER TABLE "_FinancingTypeToPlanGroup" ADD CONSTRAINT "_FinancingTypeToPlanGroup_A_fkey" FOREIGN KEY ("A") REFERENCES "FinancingType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FinancingTypeToPlanGroup" ADD CONSTRAINT "_FinancingTypeToPlanGroup_B_fkey" FOREIGN KEY ("B") REFERENCES "PlanGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

