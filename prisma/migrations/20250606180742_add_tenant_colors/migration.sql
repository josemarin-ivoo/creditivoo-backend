-- AlterTable
ALTER TABLE "Tenant" ADD COLUMN     "activeMenuItemBgColor" TEXT DEFAULT '#000000',
ADD COLUMN     "activeMenuItemIconBgColor" TEXT DEFAULT '#000000',
ADD COLUMN     "activeMenuItemIconColor" TEXT DEFAULT '#FFFFFF',
ADD COLUMN     "activeMenuItemTextColor" TEXT DEFAULT '#FFFFFF',
ADD COLUMN     "buttonColor" TEXT DEFAULT '#000000',
ADD COLUMN     "buttonHoverColor" TEXT DEFAULT '#000000',
ADD COLUMN     "buttonTextColor" TEXT DEFAULT '#FFFFFF';
