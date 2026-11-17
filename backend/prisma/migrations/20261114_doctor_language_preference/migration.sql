-- AlterTable
ALTER TABLE "doctors" ADD COLUMN IF NOT EXISTS "preferredLanguage" TEXT NOT NULL DEFAULT 'en';

