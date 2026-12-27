-- AlterTable
ALTER TABLE "User" ADD COLUMN     "is_demo" BOOLEAN NOT NULL DEFAULT false;

-- The demo school's logins already seeded become read-only demo logins
UPDATE "User" SET "is_demo" = true WHERE "email" LIKE '%@demo.shigjetademy.com';
