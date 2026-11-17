import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { VerificationStatus, IntakeTiming, PrecautionType } from '@prisma/client';

@Injectable()
export class MedicalKnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  // -------------------------------------------------------------
  // DISEASES
  // -------------------------------------------------------------
  async findAllDiseases(params: { query?: string; status?: VerificationStatus; verifiedOnly?: boolean }) {
    const where: any = {};
    if (params.status) {
      where.verificationStatus = params.status;
    } else if (params.verifiedOnly) {
      where.verificationStatus = VerificationStatus.VERIFIED;
    }

    if (params.query) {
      where.OR = [
        { englishName: { contains: params.query, mode: 'insensitive' } },
        { tamilName: { contains: params.query, mode: 'insensitive' } },
        { code: { contains: params.query, mode: 'insensitive' } },
      ];
    }
    return this.prisma.disease.findMany({
      where,
      include: {
        diseaseSymptoms: { include: { symptom: true } },
        diseaseMedicines: { include: { medicine: true } },
      },
      orderBy: { englishName: 'asc' },
    });
  }

  async findDiseaseById(id: string) {
    const disease = await this.prisma.disease.findUnique({
      where: { id },
      include: {
        diseaseSymptoms: { include: { symptom: true } },
        diseaseMedicines: {
          include: {
            medicine: {
              include: {
                instructions: true,
                precautions: true,
              },
            },
          },
        },
      },
    });
    if (!disease) throw new NotFoundException('Disease not found');
    return disease;
  }

  async createDisease(data: {
    code: string;
    englishName: string;
    tamilName: string;
    description: string;
    medicalNotes?: string;
    sourceReference?: string;
    verificationStatus?: VerificationStatus;
    symptomIds?: string[];
    medicineIds?: string[];
  }) {
    const existing = await this.prisma.disease.findUnique({ where: { code: data.code } });
    if (existing) throw new ConflictException(`Disease code ${data.code} already exists`);

    return this.prisma.disease.create({
      data: {
        code: data.code,
        englishName: data.englishName,
        tamilName: data.tamilName,
        description: data.description,
        medicalNotes: data.medicalNotes,
        sourceReference: data.sourceReference,
        verificationStatus: data.verificationStatus || VerificationStatus.PENDING,
        diseaseSymptoms: data.symptomIds
          ? {
              create: data.symptomIds.map((sId) => ({ symptomId: sId })),
            }
          : undefined,
        diseaseMedicines: data.medicineIds
          ? {
              create: data.medicineIds.map((mId) => ({ medicineId: mId })),
            }
          : undefined,
      },
    });
  }

  async verifyDisease(id: string, approverName: string, status: VerificationStatus, reviewNotes?: string) {
    const existing = await this.prisma.disease.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Disease not found');

    const timestamp = new Date().toISOString();
    const updatedNotes = `${existing.medicalNotes || ''}\n[Verified by ${approverName} on ${timestamp}]: ${reviewNotes || 'Approved'}`.trim();

    return this.prisma.disease.update({
      where: { id },
      data: {
        verificationStatus: status,
        medicalNotes: updatedNotes,
      },
    });
  }

  // -------------------------------------------------------------
  // SYMPTOMS
  // -------------------------------------------------------------
  async findAllSymptoms(params: { query?: string; status?: VerificationStatus; verifiedOnly?: boolean }) {
    const where: any = {};
    if (params.status) {
      where.verificationStatus = params.status;
    } else if (params.verifiedOnly) {
      where.verificationStatus = VerificationStatus.VERIFIED;
    }

    if (params.query) {
      where.OR = [
        { englishName: { contains: params.query, mode: 'insensitive' } },
        { tamilName: { contains: params.query, mode: 'insensitive' } },
        { synonyms: { some: { synonym: { contains: params.query, mode: 'insensitive' } } } },
      ];
    }
    return this.prisma.symptom.findMany({
      where,
      include: { synonyms: true },
      orderBy: { englishName: 'asc' },
    });
  }

  async createSymptom(data: {
    code: string;
    englishName: string;
    tamilName: string;
    description?: string;
    verificationStatus?: VerificationStatus;
    synonyms?: string[];
  }) {
    return this.prisma.symptom.create({
      data: {
        code: data.code,
        englishName: data.englishName,
        tamilName: data.tamilName,
        description: data.description,
        verificationStatus: data.verificationStatus || VerificationStatus.PENDING,
        synonyms: data.synonyms
          ? {
              create: data.synonyms.map((syn) => ({ synonym: syn })),
            }
          : undefined,
      },
      include: { synonyms: true },
    });
  }

  async verifySymptom(id: string, approverName: string, status: VerificationStatus) {
    const existing = await this.prisma.symptom.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Symptom not found');

    return this.prisma.symptom.update({
      where: { id },
      data: { verificationStatus: status },
    });
  }

  // -------------------------------------------------------------
  // MEDICINES
  // -------------------------------------------------------------
  async findAllMedicines(params: { query?: string; formulationType?: string; status?: VerificationStatus; verifiedOnly?: boolean }) {
    const where: any = {};
    if (params.status) {
      where.verificationStatus = params.status;
    } else if (params.verifiedOnly) {
      where.verificationStatus = VerificationStatus.VERIFIED;
    }

    if (params.formulationType) {
      where.formulationType = { contains: params.formulationType, mode: 'insensitive' };
    }
    if (params.query) {
      where.OR = [
        { englishName: { contains: params.query, mode: 'insensitive' } },
        { tamilName: { contains: params.query, mode: 'insensitive' } },
        { ingredients: { contains: params.query, mode: 'insensitive' } },
        { code: { contains: params.query, mode: 'insensitive' } },
      ];
    }
    return this.prisma.medicine.findMany({
      where,
      include: {
        instructions: true,
        precautions: true,
      },
      orderBy: { englishName: 'asc' },
    });
  }

  async findMedicineById(id: string) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id },
      include: {
        instructions: true,
        precautions: true,
        diseaseMedicines: { include: { disease: true } },
      },
    });
    if (!medicine) throw new NotFoundException('Medicine not found');
    return medicine;
  }

  async createMedicine(data: {
    code: string;
    englishName: string;
    tamilName: string;
    formulationType: string;
    ingredients: string;
    description: string;
    approvedIndications: string;
    sourceReference?: string;
    verificationStatus?: VerificationStatus;
    instructions?: {
      dosageForm: string;
      minDose: string;
      maxDose: string;
      unit: string;
      vehicle: string;
      intakeTiming: IntakeTiming;
      durationNotes?: string;
    };
    precautions?: {
      precautionType: PrecautionType;
      description: string;
    }[];
  }) {
    return this.prisma.medicine.create({
      data: {
        code: data.code,
        englishName: data.englishName,
        tamilName: data.tamilName,
        formulationType: data.formulationType,
        ingredients: data.ingredients,
        description: data.description,
        approvedIndications: data.approvedIndications,
        sourceReference: data.sourceReference,
        verificationStatus: data.verificationStatus || VerificationStatus.PENDING,
        instructions: data.instructions
          ? {
              create: data.instructions,
            }
          : undefined,
        precautions:
          data.precautions && data.precautions.length > 0
            ? {
                create: data.precautions,
              }
            : undefined,
      },
      include: {
        instructions: true,
        precautions: true,
      },
    });
  }

  async verifyMedicine(id: string, approverName: string, status: VerificationStatus, reviewNotes?: string) {
    const existing = await this.prisma.medicine.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Medicine not found');

    const timestamp = new Date().toISOString();
    const updatedSource = `${existing.sourceReference || 'Client Formulary'} (Verified by ${approverName} on ${timestamp})`;

    return this.prisma.medicine.update({
      where: { id },
      data: {
        verificationStatus: status,
        sourceReference: updatedSource,
      },
    });
  }

  // -------------------------------------------------------------
  // BATCH IMPORT VALIDATION & PROCESSING (DEFAULTS TO PENDING)
  // -------------------------------------------------------------
  async importBatch(type: 'diseases' | 'medicines' | 'symptoms', items: any[]) {
    const results = {
      imported: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const item of items) {
      try {
        if (type === 'diseases') {
          if (!item.code || !item.englishName || !item.tamilName) {
            results.errors.push(`Row missing required fields: ${JSON.stringify(item)}`);
            results.skipped++;
            continue;
          }
          await this.prisma.disease.upsert({
            where: { code: item.code },
            update: {
              englishName: item.englishName,
              tamilName: item.tamilName,
              description: item.description || '',
              medicalNotes: item.medicalNotes,
              sourceReference: item.sourceReference || 'Client Import (Awaiting Practitioner Verification)',
            },
            create: {
              code: item.code,
              englishName: item.englishName,
              tamilName: item.tamilName,
              description: item.description || '',
              medicalNotes: item.medicalNotes,
              sourceReference: item.sourceReference || 'Client Import (Awaiting Practitioner Verification)',
              // Strictly PENDING: Requires doctor inspection and confirmation
              verificationStatus: VerificationStatus.PENDING,
            },
          });
          results.imported++;
        } else if (type === 'medicines') {
          if (!item.code || !item.englishName || !item.tamilName || !item.ingredients) {
            results.errors.push(`Row missing required fields: ${JSON.stringify(item)}`);
            results.skipped++;
            continue;
          }
          await this.prisma.medicine.upsert({
            where: { code: item.code },
            update: {
              englishName: item.englishName,
              tamilName: item.tamilName,
              formulationType: item.formulationType || 'Chooranam',
              ingredients: item.ingredients,
              description: item.description || '',
              approvedIndications: item.approvedIndications || '',
              sourceReference: item.sourceReference || 'Client Import (Awaiting Practitioner Verification)',
            },
            create: {
              code: item.code,
              englishName: item.englishName,
              tamilName: item.tamilName,
              formulationType: item.formulationType || 'Chooranam',
              ingredients: item.ingredients,
              description: item.description || '',
              approvedIndications: item.approvedIndications || '',
              sourceReference: item.sourceReference || 'Client Import (Awaiting Practitioner Verification)',
              // Strictly PENDING: Must be verified before clinical recommendation
              verificationStatus: VerificationStatus.PENDING,
            },
          });
          results.imported++;
        }
      } catch (err: any) {
        results.errors.push(`Error on ${item.code || 'item'}: ${err.message}`);
        results.skipped++;
      }
    }

    return results;
  }
}
