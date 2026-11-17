-- AlterTable
ALTER TABLE "consultations" ADD COLUMN "provisionalDisease" TEXT,
ADD COLUMN "clinicalIntelligenceSnapshot" JSONB;

-- DropForeignKey
ALTER TABLE "consultation_symptoms" DROP CONSTRAINT "consultation_symptoms_symptomId_fkey";

-- AlterTable
ALTER TABLE "consultation_symptoms" ADD COLUMN "customSymptomName" TEXT,
ADD COLUMN "isAbsent" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "symptomId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "consultation_symptoms_consultationId_symptomId_key" ON "consultation_symptoms"("consultationId", "symptomId");

-- CreateIndex
CREATE UNIQUE INDEX "consultation_symptoms_consultationId_customSymptomName_key" ON "consultation_symptoms"("consultationId", "customSymptomName");

-- AddForeignKey
ALTER TABLE "consultation_symptoms" ADD CONSTRAINT "consultation_symptoms_symptomId_fkey" FOREIGN KEY ("symptomId") REFERENCES "symptoms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

