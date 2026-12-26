-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('en', 'sq');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "locale" "Locale" NOT NULL DEFAULT 'en';
