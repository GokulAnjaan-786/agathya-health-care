import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { VerificationStatus } from '@prisma/client';
import { MatchSymptomsDto } from './dto/match-symptoms.dto.js';

export interface CDSSMatchedSymptom {
  id: string;
  code: string;
  englishName: string;
  tamilName: string;
  nameEnglish?: string;
  nameTamil?: string;
  isCardinal: boolean;
  severityWeight: number;
}

export interface CDSSMatchedMedicine {
  id: string;
  code: string;
  englishName: string;
  tamilName: string;
  nameEnglish: string;
  nameTamil: string;
  formulationType: string;
  ingredients: string;
  description: string;
  approvedIndications: string;
  sourceReference: string | null;
  indicationNotes: string | null;
  dosage: string;
  vehicle: string;
  timing: string;
  duration: string;
  frequency: string;
  morningInstructions?: string | null;
  afternoonInstructions?: string | null;
  nightInstructions?: string | null;
  pathiyam: {
    foodsToInclude: string[];
    foodsToAvoid: string[];
    allowedFoods: string[];
    avoidedFoods: string[];
    dietaryInstructions: string | null;
  };
  precautions: any[];
}

export interface CDSSDiseaseMatch {
  disease: {
    id: string;
    code: string;
    englishName: string;
    tamilName: string;
    description: string;
    medicalNotes: string | null;
    sourceReference: string | null;
  };
  diseaseId: string;
  diseaseCode: string;
  nameEnglish: string;
  nameTamil: string;
  description: string;
  matchedCount: number;
  totalDiseaseSymptoms: number;
  totalMappedSymptoms: number;
  coverageScore: number;
  coverageScorePercent: number;
  matchScore: number;
  matchScorePercent: number;
  scoreType: string;
  scoreDisclaimer: string;
  cardinalMatched: boolean;
  cardinalAbsent: boolean;
  hasCardinalMatch: boolean;
  matchingSymptoms: CDSSMatchedSymptom[];
  matchedSymptoms: CDSSMatchedSymptom[];
  absentSymptoms: CDSSMatchedSymptom[];
  unassessedSymptoms: CDSSMatchedSymptom[];
  missingSymptoms: CDSSMatchedSymptom[];
  explanation: string;
  matchReason: string;
  hasVerifiedMedicines: boolean;
  noMedicineNotice: string | null;
  medicines: CDSSMatchedMedicine[];
}

@Injectable()
export class CdssService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async matchSymptoms(clinicId: string, userId: string, dto: MatchSymptomsDto) {
    // 1. Resolve present and absent symptom IDs safely
    const presentIds = Array.from(
      new Set(dto.presentSymptomIds || dto.symptomIds || []),
    );
    const absentIds = Array.from(
      new Set((dto.absentSymptomIds || []).filter((id) => !presentIds.includes(id))),
    );
    const customSymptoms = dto.customSymptoms || [];

    // Zero-symptoms guard
    if (presentIds.length === 0 && customSymptoms.length === 0 && absentIds.length === 0) {
      return {
        status: 'NO_SYMPTOMS_ENTERED',
        message: 'No patient symptoms have been recorded for clinical intelligence evaluation.',
        selectedSymptoms: [],
        presentSymptoms: [],
        absentSymptoms: [],
        customSymptoms: [],
        evaluatedSymptomCount: 0,
        totalMatches: 0,
        matches: [],
        clinicalDisclaimer:
          'POSSIBLE CLINICAL MATCHES FOR PRACTITIONER EVALUATION ONLY. Not an autonomous diagnosis. Practitioner verification required.',
      };
    }

    // 2. Retrieve verified symptom records from database
    const [presentSymptoms, absentSymptoms] = await Promise.all([
      presentIds.length > 0
        ? this.prisma.symptom.findMany({
            where: { id: { in: presentIds } },
            select: {
              id: true,
              code: true,
              englishName: true,
              tamilName: true,
              description: true,
            },
          })
        : [],
      absentIds.length > 0
        ? this.prisma.symptom.findMany({
            where: { id: { in: absentIds } },
            select: {
              id: true,
              code: true,
              englishName: true,
              tamilName: true,
              description: true,
            },
          })
        : [],
    ]);

    // 3. Identify candidate diseases having at least one present symptom mapping
    let candidateDiseaseIds: string[] = [];
    if (presentIds.length > 0) {
      const candidateMappings = await this.prisma.diseaseSymptom.findMany({
        where: { symptomId: { in: presentIds } },
        select: { diseaseId: true },
      });
      candidateDiseaseIds = Array.from(new Set(candidateMappings.map((m) => m.diseaseId)));
    }

    if (candidateDiseaseIds.length === 0) {
      return {
        status: 'NO_DATABASE_MAPPINGS',
        message:
          "No diseases in the clinic's verified medical database currently match the recorded symptoms.",
        selectedSymptoms: presentSymptoms,
        presentSymptoms,
        absentSymptoms,
        customSymptoms,
        evaluatedSymptomCount:
          presentSymptoms.length + absentSymptoms.length + customSymptoms.length,
        totalMatches: 0,
        matches: [],
        clinicalDisclaimer:
          'POSSIBLE CLINICAL MATCHES FOR PRACTITIONER EVALUATION ONLY. Not an autonomous diagnosis. Practitioner verification required.',
      };
    }

    // 4. Load candidate diseases with their complete verified symptom mappings and verified medicines
    const diseases = await this.prisma.disease.findMany({
      where: {
        id: { in: candidateDiseaseIds },
        verificationStatus: VerificationStatus.VERIFIED,
      },
      include: {
        diseaseSymptoms: {
          include: {
            symptom: {
              select: {
                id: true,
                code: true,
                englishName: true,
                tamilName: true,
              },
            },
          },
        },
        diseaseMedicines: {
          where: {
            medicine: {
              verificationStatus: VerificationStatus.VERIFIED,
            },
          },
          include: {
            medicine: {
              include: {
                instructions: true,
                pathiyam: true,
                precautions: true,
              },
            },
          },
        },
      },
    });

    // 5. Deterministic symptom matching and database coverage calculation
    const matches: CDSSDiseaseMatch[] = [];

    for (const disease of diseases) {
      const allMappedSymptoms = disease.diseaseSymptoms;
      const matchingSymptoms: CDSSMatchedSymptom[] = [];
      const absentSymptomsForDisease: CDSSMatchedSymptom[] = [];
      const unassessedSymptoms: CDSSMatchedSymptom[] = [];

      let cardinalMatched = false;
      let cardinalAbsent = false;
      const cardinalAbsentNames: string[] = [];

      for (const ds of allMappedSymptoms) {
        const item: CDSSMatchedSymptom = {
          id: ds.symptom.id,
          code: ds.symptom.code,
          englishName: ds.symptom.englishName,
          tamilName: ds.symptom.tamilName,
          nameEnglish: ds.symptom.englishName,
          nameTamil: ds.symptom.tamilName,
          isCardinal: ds.isCardinal,
          severityWeight: ds.severityWeight,
        };

        if (presentIds.includes(ds.symptomId)) {
          matchingSymptoms.push(item);
          if (ds.isCardinal) {
            cardinalMatched = true;
          }
        } else if (absentIds.includes(ds.symptomId)) {
          absentSymptomsForDisease.push(item);
          if (ds.isCardinal) {
            cardinalAbsent = true;
            cardinalAbsentNames.push(ds.symptom.englishName);
          }
        } else {
          unassessedSymptoms.push(item);
        }
      }

      const totalMapped = allMappedSymptoms.length;
      const matchedCount = matchingSymptoms.length;

      // Pure database coverage score (never disease probability)
      const coverageScore =
        totalMapped > 0 ? Math.round((matchedCount / totalMapped) * 100) : 0;

      // Factual, explainable matching reason
      let explanation = `This disease appears as a possible match because ${matchedCount} of the ${totalMapped} symptoms mapped to this disease in the clinic's verified medical database are present in this evaluation.`;
      if (cardinalMatched) {
        const cardinalPresent = matchingSymptoms
          .filter((s) => s.isCardinal)
          .map((s) => s.englishName);
        explanation += ` Includes cardinal indicator: ${cardinalPresent.join(', ')}.`;
      }
      if (absentSymptomsForDisease.length > 0) {
        explanation += ` Clinician confirmed absent: ${absentSymptomsForDisease.map((s) => s.englishName).join(', ')}.`;
      }
      if (cardinalAbsent) {
        explanation += ` Note: Cardinal indicator '${cardinalAbsentNames.join(', ')}' was confirmed absent by the clinician.`;
      }
      if (unassessedSymptoms.length > 0) {
        explanation += ` ${unassessedSymptoms.length} classical symptom(s) remain unassessed.`;
      }

      // Map verified medicines
      const verifiedMedicines: CDSSMatchedMedicine[] = disease.diseaseMedicines.map((dm) => {
        const med = dm.medicine;
        const inst = med.instructions?.[0];
        const path = med.pathiyam;
        return {
          id: med.id,
          code: med.code,
          englishName: med.englishName,
          tamilName: med.tamilName,
          nameEnglish: med.englishName,
          nameTamil: med.tamilName,
          formulationType: med.formulationType,
          ingredients: med.ingredients,
          description: med.description,
          approvedIndications: med.approvedIndications,
          sourceReference: med.sourceReference,
          indicationNotes: dm.indicationNotes,
          dosage: inst?.prescribedDosage || '1 to 2 grams',
          vehicle: inst?.vehicle || (inst as any)?.anupanam || 'Honey / Warm Water',
          timing: inst?.intakeTiming || 'AFTER_FOOD',
          duration: inst?.treatmentDuration ? `${inst.treatmentDuration} days` : '15 days',
          frequency: inst?.frequency || 'Twice daily (Morning & Night)',
          morningInstructions: inst?.morningInstructions || null,
          afternoonInstructions: inst?.afternoonInstructions || null,
          nightInstructions: inst?.nightInstructions || null,
          pathiyam: {
            foodsToInclude: path?.foodsAllowed || (path as any)?.foodsToInclude || [],
            foodsToAvoid: path?.foodsToAvoid || [],
            allowedFoods: path?.foodsAllowed || (path as any)?.allowedFoods || [],
            avoidedFoods: path?.foodsToAvoid || (path as any)?.avoidedFoods || [],
            dietaryInstructions: path?.additionalInstructions || (path as any)?.dietaryInstructions || null,
          },
          precautions: med.precautions || [],
        };
      });

      const hasVerifiedMedicines = verifiedMedicines.length > 0;
      const noMedicineNotice = hasVerifiedMedicines
        ? null
        : 'No verified medicine mapping is available for this disease in the clinic database.';

      matches.push({
        disease: {
          id: disease.id,
          code: disease.code,
          englishName: disease.englishName,
          tamilName: disease.tamilName,
          description: disease.description,
          medicalNotes: disease.medicalNotes,
          sourceReference: disease.sourceReference,
        },
        diseaseId: disease.id,
        diseaseCode: disease.code,
        nameEnglish: disease.englishName,
        nameTamil: disease.tamilName,
        description: disease.description,
        matchedCount,
        totalDiseaseSymptoms: totalMapped,
        totalMappedSymptoms: totalMapped,
        coverageScore,
        coverageScorePercent: coverageScore,
        matchScore: coverageScore,
        matchScorePercent: coverageScore,
        scoreType: 'DATABASE_SYMPTOM_COVERAGE',
        scoreDisclaimer:
          'Database symptom coverage measure only. Does not represent diagnostic probability or certainty.',
        cardinalMatched,
        cardinalAbsent,
        hasCardinalMatch: cardinalMatched,
        matchingSymptoms,
        matchedSymptoms: matchingSymptoms,
        absentSymptoms: absentSymptomsForDisease,
        unassessedSymptoms,
        missingSymptoms: unassessedSymptoms,
        explanation,
        matchReason: explanation,
        hasVerifiedMedicines,
        noMedicineNotice,
        medicines: verifiedMedicines,
      });
    }

    // 6. Rank matches:
    // Prioritize diseases with cardinal symptoms present (and no cardinal symptom confirmed absent)
    // Then sort by highest database coverage score descending
    // Then by total matched symptoms count descending
    matches.sort((a, b) => {
      const aValidCardinal = a.cardinalMatched && !a.cardinalAbsent;
      const bValidCardinal = b.cardinalMatched && !b.cardinalAbsent;

      if (aValidCardinal !== bValidCardinal) {
        return aValidCardinal ? -1 : 1;
      }
      if (a.cardinalAbsent !== b.cardinalAbsent) {
        return a.cardinalAbsent ? 1 : -1;
      }
      if (b.coverageScore !== a.coverageScore) {
        return b.coverageScore - a.coverageScore;
      }
      return b.matchedCount - a.matchedCount;
    });

    // 7. Audit logging if patientId is provided
    if (dto.patientId) {
      await this.auditLogs.log({
        clinicId,
        userId,
        action: 'CDSS_EVALUATION_REVIEWED',
        entityType: 'PATIENT',
        entityId: dto.patientId,
        changes: {
          evaluatedSymptomsCount:
            presentSymptoms.length + absentSymptoms.length + customSymptoms.length,
          possibleMatchesCount: matches.length,
          topMatch: matches[0]?.disease?.englishName || 'None',
          consultationId: dto.consultationId,
        },
      });
    }

    return {
      status: 'SUCCESS',
      selectedSymptoms: presentSymptoms,
      presentSymptoms,
      absentSymptoms,
      customSymptoms,
      evaluatedSymptomCount:
        presentSymptoms.length + absentSymptoms.length + customSymptoms.length,
      totalMatches: matches.length,
      matches,
      clinicalDisclaimer:
        'POSSIBLE CLINICAL MATCHES FOR PRACTITIONER EVALUATION ONLY. Not an autonomous diagnosis. Practitioner verification required.',
    };
  }

  async getDiseaseMedicines(diseaseId: string) {
    const disease = await this.prisma.disease.findUnique({
      where: { id: diseaseId },
      include: {
        diseaseMedicines: {
          where: {
            medicine: {
              verificationStatus: VerificationStatus.VERIFIED,
            },
          },
          include: {
            medicine: {
              include: {
                instructions: true,
                pathiyam: true,
                precautions: true,
              },
            },
          },
        },
      },
    });

    if (!disease) return [];

    return disease.diseaseMedicines.map((dm) => {
      const med = dm.medicine;
      const inst = med.instructions?.[0];
      const path = med.pathiyam;
      return {
        id: med.id,
        code: med.code,
        englishName: med.englishName,
        tamilName: med.tamilName,
        nameEnglish: med.englishName,
        nameTamil: med.tamilName,
        formulationType: med.formulationType,
        ingredients: med.ingredients,
        description: med.description,
        approvedIndications: med.approvedIndications,
        sourceReference: med.sourceReference,
        indicationNotes: dm.indicationNotes,
        dosage: inst?.prescribedDosage || '1 to 2 grams',
        vehicle: inst?.vehicle || (inst as any)?.anupanam || 'Honey / Warm Water',
        timing: inst?.intakeTiming || 'AFTER_FOOD',
        duration: inst?.treatmentDuration ? `${inst.treatmentDuration} days` : '15 days',
        frequency: inst?.frequency || 'Twice daily',
        pathiyam: {
          foodsToInclude: path?.foodsAllowed || (path as any)?.foodsToInclude || [],
          foodsToAvoid: path?.foodsToAvoid || [],
          allowedFoods: path?.foodsAllowed || (path as any)?.allowedFoods || [],
          avoidedFoods: path?.foodsToAvoid || (path as any)?.avoidedFoods || [],
          dietaryInstructions: path?.additionalInstructions || (path as any)?.dietaryInstructions || null,
        },
        precautions: med.precautions || [],
      };
    });
  }
}
