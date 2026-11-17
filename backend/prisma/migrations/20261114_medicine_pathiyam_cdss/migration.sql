-- AlterEnum
ALTER TYPE "VerificationStatus" ADD VALUE 'DRAFT';

-- AlterTable
ALTER TABLE "medicine_instructions" ADD COLUMN     "afternoonInstructions" TEXT,
ADD COLUMN     "frequency" TEXT,
ADD COLUMN     "morningInstructions" TEXT,
ADD COLUMN     "nightInstructions" TEXT,
ADD COLUMN     "prescribedDosage" TEXT,
ADD COLUMN     "specialInstructions" TEXT,
ADD COLUMN     "treatmentDuration" TEXT;

-- AlterTable
ALTER TABLE "medicines" ADD COLUMN     "alternativeNames" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "medicine_pathiyam" (
    "id" TEXT NOT NULL,
    "medicineId" TEXT NOT NULL,
    "foodsAllowed" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "foodsToAvoid" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lifestyleInstructions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "specialPrecautions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "additionalInstructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medicine_pathiyam_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "medicine_pathiyam_medicineId_key" ON "medicine_pathiyam"("medicineId");

-- AddForeignKey
ALTER TABLE "medicine_pathiyam" ADD CONSTRAINT "medicine_pathiyam_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

