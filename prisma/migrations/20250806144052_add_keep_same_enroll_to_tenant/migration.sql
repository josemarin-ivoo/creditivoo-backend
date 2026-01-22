-- ✅ Hacer los DROP de índices sin fallar si ya no existen
DROP INDEX IF EXISTS "RegisteredDevice_registrationToken_key";
DROP INDEX IF EXISTS "RegisteredDevice_token_key";

-- ✅ PaymentReference.storeId: agregar solo si falta
ALTER TABLE "PaymentReference"
  ADD COLUMN IF NOT EXISTS "storeId" INTEGER;

-- ✅ Tenant: agregar columnas solo si faltan
ALTER TABLE "Tenant"
  ADD COLUMN IF NOT EXISTS "keepSameEnroll" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "storedEnrollData" JSONB;

-- ✅ Normalizar keepSameEnroll a NOT NULL DEFAULT false sin romper datos existentes
ALTER TABLE "Tenant"
  ALTER COLUMN "keepSameEnroll" SET DEFAULT false;

UPDATE "Tenant"
SET "keepSameEnroll" = false
WHERE "keepSameEnroll" IS NULL;

ALTER TABLE "Tenant"
  ALTER COLUMN "keepSameEnroll" SET NOT NULL;

-- ✅ Agregar el FK solo si no existe con ese nombre
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'PaymentReference_storeId_fkey'
  ) THEN
    ALTER TABLE "PaymentReference"
      ADD CONSTRAINT "PaymentReference_storeId_fkey"
      FOREIGN KEY ("storeId") REFERENCES "Store"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
