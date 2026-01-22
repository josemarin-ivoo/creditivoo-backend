-- This is your SQL file for the migration
-- Set a default value for existing rows
ALTER TABLE "User" ADD COLUMN "roleId" INTEGER;

-- Create the Role enum if it doesn't exist
CREATE TYPE "RoleName" AS ENUM ('SUPER_ADMIN', 'SALES', 'USER');

-- Create the Role table if it doesn't exist
CREATE TABLE "Role" (
  "id" SERIAL PRIMARY KEY,
  "name" "RoleName" NOT NULL UNIQUE
);

-- Insert default roles
INSERT INTO "Role" (name) VALUES ('SUPER_ADMIN');
INSERT INTO "Role" (name) VALUES ('SALES');
INSERT INTO "Role" (name) VALUES ('USER');

-- Update existing users to have the default role
UPDATE "User" SET "roleId" = (SELECT "id" FROM "Role" WHERE "name" = 'USER');

-- Alter the column to be non-nullable
ALTER TABLE "User" ALTER COLUMN "roleId" SET NOT NULL;

-- Add the foreign key constraint
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE SET NULL ON UPDATE CASCADE;
