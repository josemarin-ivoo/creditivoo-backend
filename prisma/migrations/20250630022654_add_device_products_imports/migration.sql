-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "description" TEXT;

-- AlterTable
ALTER TABLE "Inventory" ADD COLUMN     "is_imported" BOOLEAN DEFAULT false;
