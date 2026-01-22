-- Migration: Simplify ACL - Remove Permission model and use actions array
-- This migration removes the Permission model and updates AccessControl to use an actions array

-- Step 1: Add the new 'actions' column to AccessControl table
ALTER TABLE "AccessControl" ADD COLUMN IF NOT EXISTS "actions" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Step 2: Migrate existing permissions to actions array
-- For each AccessControl, convert the Permission booleans to an actions array
UPDATE "AccessControl" ac
SET "actions" = (
  SELECT ARRAY_AGG(action)
  FROM (
    SELECT CASE 
      WHEN p."view" = true THEN 'view'
    END as action
    FROM "Permission" p
    WHERE p."id" = ac."permissionId"
    UNION ALL
    SELECT CASE 
      WHEN p."create" = true THEN 'create'
    END
    FROM "Permission" p
    WHERE p."id" = ac."permissionId"
    UNION ALL
    SELECT CASE 
      WHEN p."edit" = true THEN 'edit'
    END
    FROM "Permission" p
    WHERE p."id" = ac."permissionId"
    UNION ALL
    SELECT CASE 
      WHEN p."delete" = true THEN 'delete'
    END
    FROM "Permission" p
    WHERE p."id" = ac."permissionId"
  ) sub
  WHERE action IS NOT NULL
)
WHERE EXISTS (SELECT 1 FROM "Permission" p WHERE p."id" = ac."permissionId");

-- Step 3: Remove the foreign key constraint from AccessControl to Permission
ALTER TABLE "AccessControl" DROP CONSTRAINT IF EXISTS "AccessControl_permissionId_fkey";

-- Step 4: Remove the unique constraint on permissionId
DROP INDEX IF EXISTS "AccessControl_permissionId_key";

-- Step 5: Drop the permissionId column
ALTER TABLE "AccessControl" DROP COLUMN IF EXISTS "permissionId";

-- Step 6: Drop the Permission table
DROP TABLE IF EXISTS "Permission";

-- Step 7: Ensure the unique constraint on (customRoleId, screenName) exists
-- (This should already exist, but we ensure it)
CREATE UNIQUE INDEX IF NOT EXISTS "AccessControl_customRoleId_screenName_key" 
ON "AccessControl"("customRoleId", "screenName");

-- Step 8: Make actions column NOT NULL (after migration)
ALTER TABLE "AccessControl" ALTER COLUMN "actions" SET NOT NULL;

