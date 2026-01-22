-- Step 1: Create a new type for `RoleName`
CREATE TYPE "RoleName_new" AS ENUM ('SUPER_ADMIN', 'SALES', 'ADMIN', 'CUSTOMER');

-- Step 2: Create a temporary column to store the new enum values
ALTER TABLE "Role" ADD COLUMN "name_temp" "RoleName_new";

-- Step 3: Update existing values to new enum
UPDATE "Role" SET "name_temp" = 'CUSTOMER' WHERE "name" = 'USER';
UPDATE "Role" SET "name_temp" = "name"::text::"RoleName_new" WHERE "name" != 'USER';

-- Step 4: Drop the old column
ALTER TABLE "Role" DROP COLUMN "name";

-- Step 5: Rename the temporary column to the original column name
ALTER TABLE "Role" RENAME COLUMN "name_temp" TO "name";

-- Step 6: Drop the old enum type and rename the new one
DROP TYPE "RoleName";
ALTER TYPE "RoleName_new" RENAME TO "RoleName";

-- Step 7: Create a new type for `DeviceStatus`
CREATE TYPE "DeviceStatus_new" AS ENUM ('AVAILABLE', 'DISCONTINUED');

-- Step 8: Create a temporary column to store the new enum values
ALTER TABLE "Device" ADD COLUMN "status_temp" "DeviceStatus_new";

-- Step 9: Update existing values to new enum
UPDATE "Device" SET "status_temp" = "status"::text::"DeviceStatus_new";

-- Step 10: Drop the old column
ALTER TABLE "Device" DROP COLUMN "status";

-- Step 11: Rename the temporary column to the original column name
ALTER TABLE "Device" RENAME COLUMN "status_temp" TO "status";

-- Step 12: Drop the old enum type and rename the new one
DROP TYPE "DeviceStatus";
ALTER TYPE "DeviceStatus_new" RENAME TO "DeviceStatus";
