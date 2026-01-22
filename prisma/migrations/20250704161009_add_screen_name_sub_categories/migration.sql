-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ScreenName" ADD VALUE 'SUB_CATEGORIES';
ALTER TYPE "ScreenName" ADD VALUE 'ADD_SUB_CATEGORY';
ALTER TYPE "ScreenName" ADD VALUE 'EDIT_SUB_CATEGORY';
