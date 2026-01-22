-- AlterTable
ALTER TABLE "PlanGroup" ADD COLUMN     "isPlusPlan" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isPlusUser" BOOLEAN NOT NULL DEFAULT false;
