import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { VerificationStatus, Prisma } from '@prisma/client';
import { CreateMedicineDto } from './dto/create-medicine.dto.js';
import { UpdateMedicineDto } from './dto/update-medicine.dto.js';
import { QueryMedicineDto } from './dto/query-medicine.dto.js';
import { VerifyMedicineDto } from './dto/verify-medicine.dto.js';

@Injectable()
export class MedicinesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private async generateMedicineCode(): Promise<string> {
    const count = await this.prisma.medicine.count();
    return `MED-${(count + 1).toString().padStart(3, '0')}`;
  }

  async create(clinicId: string, doctorId: string, userId: string, dto: CreateMedicineDto) {
    const code = dto.code ? dto.code.trim() : await this.generateMedicineCode();

    // Check unique code
    const existing = await this.prisma.medicine.findUnique({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Medicine with code '${code}' already exists`);
    }

    // Default status to DRAFT or PENDING, never automatically VERIFIED
    const status = dto.verificationStatus === VerificationStatus.VERIFIED
      ? VerificationStatus.PENDING
      : dto.verificationStatus || VerificationStatus.DRAFT;

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Create Core Medicine
      const med = await tx.medicine.create({
        data: {
          code,
          englishName: dto.englishName.trim(),
          tamilName: dto.tamilName.trim(),
          alternativeNames: dto.alternativeNames || [],
          formulationType: dto.formulationType.trim(),
          ingredients: dto.ingredients.trim(),
          description: dto.description.trim(),
          approvedIndications: dto.approvedIndications.trim(),
          sourceReference: dto.sourceReference || 'Practitioner Formulary',
          verificationStatus: status,
        },
      });

      // 2. Create Pathiyam
      if (dto.pathiyam) {
        await tx.medicinePathiyam.create({
          data: {
            medicineId: med.id,
            foodsAllowed: dto.pathiyam.foodsAllowed || [],
            foodsToAvoid: dto.pathiyam.foodsToAvoid || [],
            lifestyleInstructions: dto.pathiyam.lifestyleInstructions || [],
            specialPrecautions: dto.pathiyam.specialPrecautions || [],
            additionalInstructions: dto.pathiyam.additionalInstructions,
          },
        });
      }

      // 3. Create Instruction details
      if (dto.instructions) {
        await tx.medicineInstruction.create({
          data: {
            medicineId: med.id,
            dosageForm: dto.instructions.dosageForm || dto.formulationType,
            minDose: dto.instructions.minDose || '1',
            maxDose: dto.instructions.maxDose || '2',
            unit: dto.instructions.unit || 'g',
            vehicle: dto.instructions.vehicle || dto.instructions.anupanam || 'Warm water',
            intakeTiming: (dto.instructions.intakeTiming || dto.instructions.timing || 'AFTER_FOOD') as any,
            durationNotes: dto.instructions.durationNotes,
            prescribedDosage: dto.instructions.prescribedDosage,
            morningInstructions: dto.instructions.morningInstructions,
            afternoonInstructions: dto.instructions.afternoonInstructions,
            nightInstructions: dto.instructions.nightInstructions,
            frequency: dto.instructions.frequency || 'Twice daily',
            treatmentDuration: dto.instructions.treatmentDuration || '15 days',
            specialInstructions: dto.instructions.specialInstructions,
          },
        });
      }

      // 4. Map Diseases (avoiding duplicates)
      if (dto.diseaseIds && dto.diseaseIds.length > 0) {
        const uniqueDiseaseIds = Array.from(new Set(dto.diseaseIds));
        for (const diseaseId of uniqueDiseaseIds) {
          await tx.diseaseMedicine.create({
            data: {
              medicineId: med.id,
              diseaseId,
              indicationNotes: dto.diseaseNotes || 'Clinical indication mapping',
            },
          });
        }
      }

      return med;
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId,
      action: 'MEDICINE_CREATED',
      entityType: 'MEDICINE',
      entityId: result.id,
      changes: {
        code: result.code,
        englishName: result.englishName,
        formulationType: result.formulationType,
        verificationStatus: result.verificationStatus,
      },
    });

    return this.findOne(result.id);
  }

  async findAll(params: QueryMedicineDto) {
    const page = params.page ? Math.max(1, parseInt(params.page, 10)) : 1;
    const limit = params.limit ? Math.min(100, Math.max(1, parseInt(params.limit, 10))) : 20;
    const skip = (page - 1) * limit;

    const where: Prisma.MedicineWhereInput = {};

    // Search query across name, code, alternative names, indications
    if (params.query && params.query.trim()) {
      const q = params.query.trim();
      where.OR = [
        { englishName: { contains: q, mode: 'insensitive' } },
        { tamilName: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { approvedIndications: { contains: q, mode: 'insensitive' } },
        { alternativeNames: { has: q } },
      ];
    }

    if (params.formulationType && params.formulationType.trim()) {
      where.formulationType = { contains: params.formulationType.trim(), mode: 'insensitive' };
    }

    if (params.status) {
      where.verificationStatus = params.status;
    }

    if (params.verifiedOnly === 'true' || params.verifiedOnly === '1') {
      where.verificationStatus = VerificationStatus.VERIFIED;
    }

    const orderBy: Prisma.MedicineOrderByWithRelationInput = {};
    const sortField = params.sortBy || 'createdAt';
    const sortOrder = params.sortOrder === 'asc' ? 'asc' : 'desc';
    (orderBy as any)[sortField] = sortOrder;

    const [total, medicines] = await Promise.all([
      this.prisma.medicine.count({ where }),
      this.prisma.medicine.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          pathiyam: true,
          instructions: true,
          diseaseMedicines: {
            include: {
              disease: {
                select: {
                  id: true,
                  code: true,
                  englishName: true,
                  tamilName: true,
                  diseaseSymptoms: {
                    select: { symptomId: true },
                  },
                },
              },
            },
          },
          prescriptionItems: {
            select: {
              id: true,
              prescription: {
                select: { patientId: true },
              },
            },
          },
        },
      }),
    ]);

    const mappedMedicines = medicines.map((m) => {
      // Calculate mapped disease and symptom counts
      const mappedDiseasesCount = m.diseaseMedicines.length;
      const distinctSymptomIds = new Set<string>();
      m.diseaseMedicines.forEach((dm) => {
        dm.disease?.diseaseSymptoms?.forEach((ds) => {
          if (ds.symptomId) distinctSymptomIds.add(ds.symptomId);
        });
      });
      const mappedSymptomsCount = distinctSymptomIds.size;

      // Calculate distinct prescribed patients count
      const distinctPatientIds = new Set<string>();
      m.prescriptionItems?.forEach((pi) => {
        if (pi.prescription?.patientId) {
          distinctPatientIds.add(pi.prescription.patientId);
        }
      });
      const prescribedPatientsCount = distinctPatientIds.size;
      const totalPrescriptionsCount = m.prescriptionItems?.length || 0;

      return {
        ...m,
        nameEnglish: m.englishName,
        nameTamil: m.tamilName,
        mappedDiseasesCount,
        mappedSymptomsCount,
        prescribedPatientsCount,
        totalPrescriptionsCount,
      };
    });

    return {
      data: mappedMedicines,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id },
      include: {
        pathiyam: true,
        instructions: true,
        precautions: true,
        prescriptionItems: {
          select: {
            id: true,
            prescription: {
              select: { patientId: true },
            },
          },
        },
        diseaseMedicines: {
          include: {
            disease: {
              select: {
                id: true,
                code: true,
                englishName: true,
                tamilName: true,
                description: true,
                diseaseSymptoms: {
                  include: {
                    symptom: {
                      select: { id: true, code: true, englishName: true, tamilName: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!medicine) {
      throw new NotFoundException(`Medicine with ID '${id}' not found`);
    }

    // Extract associated symptoms
    const distinctSymptomMap = new Map<string, any>();
    medicine.diseaseMedicines.forEach((dm) => {
      dm.disease?.diseaseSymptoms?.forEach((ds) => {
        if (ds.symptom && !distinctSymptomMap.has(ds.symptom.id)) {
          distinctSymptomMap.set(ds.symptom.id, {
            ...ds.symptom,
            isCardinal: ds.isCardinal,
          });
        }
      });
    });
    const associatedSymptoms = Array.from(distinctSymptomMap.values());

    const distinctPatients = new Set<string>();
    medicine.prescriptionItems?.forEach((pi) => {
      if (pi.prescription?.patientId) {
        distinctPatients.add(pi.prescription.patientId);
      }
    });

    return {
      ...medicine,
      nameEnglish: medicine.englishName,
      nameTamil: medicine.tamilName,
      associatedSymptoms,
      mappedDiseasesCount: medicine.diseaseMedicines.length,
      mappedSymptomsCount: associatedSymptoms.length,
      prescribedPatientsCount: distinctPatients.size,
      totalPrescriptionsCount: medicine.prescriptionItems?.length || 0,
    };
  }

  async update(id: string, clinicId: string, doctorId: string, userId: string, dto: UpdateMedicineDto) {
    const existing = await this.prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Medicine with ID '${id}' not found`);
    }

    await this.prisma.$transaction(async (tx) => {
      // 1. Update Core Fields
      await tx.medicine.update({
        where: { id },
        data: {
          englishName: dto.englishName?.trim(),
          tamilName: dto.tamilName?.trim(),
          alternativeNames: dto.alternativeNames,
          formulationType: dto.formulationType?.trim(),
          ingredients: dto.ingredients?.trim(),
          description: dto.description?.trim(),
          approvedIndications: dto.approvedIndications?.trim(),
          sourceReference: dto.sourceReference,
          verificationStatus: dto.verificationStatus,
        },
      });

      // 2. Upsert Pathiyam
      if (dto.pathiyam) {
        await tx.medicinePathiyam.upsert({
          where: { medicineId: id },
          update: {
            foodsAllowed: dto.pathiyam.foodsAllowed,
            foodsToAvoid: dto.pathiyam.foodsToAvoid,
            lifestyleInstructions: dto.pathiyam.lifestyleInstructions,
            specialPrecautions: dto.pathiyam.specialPrecautions,
            additionalInstructions: dto.pathiyam.additionalInstructions,
          },
          create: {
            medicineId: id,
            foodsAllowed: dto.pathiyam.foodsAllowed || [],
            foodsToAvoid: dto.pathiyam.foodsToAvoid || [],
            lifestyleInstructions: dto.pathiyam.lifestyleInstructions || [],
            specialPrecautions: dto.pathiyam.specialPrecautions || [],
            additionalInstructions: dto.pathiyam.additionalInstructions,
          },
        });
      }

      // 3. Upsert / update instructions
      if (dto.instructions) {
        const existingInst = await tx.medicineInstruction.findFirst({ where: { medicineId: id } });
        if (existingInst) {
          await tx.medicineInstruction.update({
            where: { id: existingInst.id },
            data: {
              dosageForm: dto.instructions.dosageForm,
              minDose: dto.instructions.minDose,
              maxDose: dto.instructions.maxDose,
              unit: dto.instructions.unit,
              vehicle: dto.instructions.vehicle !== undefined ? dto.instructions.vehicle : dto.instructions.anupanam,
              intakeTiming: (dto.instructions.intakeTiming !== undefined ? dto.instructions.intakeTiming : dto.instructions.timing) as any,
              durationNotes: dto.instructions.durationNotes,
              prescribedDosage: dto.instructions.prescribedDosage,
              morningInstructions: dto.instructions.morningInstructions,
              afternoonInstructions: dto.instructions.afternoonInstructions,
              nightInstructions: dto.instructions.nightInstructions,
              frequency: dto.instructions.frequency,
              treatmentDuration: dto.instructions.treatmentDuration,
              specialInstructions: dto.instructions.specialInstructions,
            },
          });
        } else {
          await tx.medicineInstruction.create({
            data: {
              medicineId: id,
              dosageForm: dto.instructions.dosageForm || 'Chooranam',
              minDose: dto.instructions.minDose || '1',
              maxDose: dto.instructions.maxDose || '2',
              unit: dto.instructions.unit || 'g',
              vehicle: dto.instructions.vehicle || dto.instructions.anupanam || 'Warm water',
              intakeTiming: (dto.instructions.intakeTiming || dto.instructions.timing || 'AFTER_FOOD') as any,
              prescribedDosage: dto.instructions.prescribedDosage,
              morningInstructions: dto.instructions.morningInstructions,
              afternoonInstructions: dto.instructions.afternoonInstructions,
              nightInstructions: dto.instructions.nightInstructions,
              frequency: dto.instructions.frequency,
              treatmentDuration: dto.instructions.treatmentDuration,
              specialInstructions: dto.instructions.specialInstructions,
            },
          });
        }
      }

      // 4. Update Disease Mappings
      if (dto.diseaseIds) {
        // Delete previous mappings
        await tx.diseaseMedicine.deleteMany({ where: { medicineId: id } });
        // Insert new unique mappings
        const uniqueIds = Array.from(new Set(dto.diseaseIds));
        for (const diseaseId of uniqueIds) {
          await tx.diseaseMedicine.create({
            data: {
              medicineId: id,
              diseaseId,
              indicationNotes: dto.diseaseNotes || 'Updated clinical mapping',
            },
          });
        }
      }
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId,
      action: 'MEDICINE_UPDATED',
      entityType: 'MEDICINE',
      entityId: id,
      changes: {
        code: existing.code,
        updatedFields: Object.keys(dto),
      },
    });

    return this.findOne(id);
  }

  async verify(id: string, clinicId: string, doctorId: string, userId: string, approverName: string, dto: VerifyMedicineDto) {
    const existing = await this.prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Medicine with ID '${id}' not found`);
    }

    const timestamp = new Date().toISOString();
    const updatedSource = `${existing.sourceReference || 'Client Formulary'} (Verified by ${approverName} on ${timestamp}${dto.reviewNotes ? ` - ${dto.reviewNotes}` : ''})`;

    const updated = await this.prisma.medicine.update({
      where: { id },
      data: {
        verificationStatus: dto.status,
        sourceReference: updatedSource,
      },
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId,
      action: dto.status === VerificationStatus.VERIFIED ? 'MEDICINE_APPROVED' : 'MEDICINE_REJECTED',
      entityType: 'MEDICINE',
      entityId: id,
      changes: {
        code: existing.code,
        previousStatus: existing.verificationStatus,
        newStatus: dto.status,
        approverName,
        reviewNotes: dto.reviewNotes,
      },
    });

    return this.findOne(id);
  }

  async archive(id: string, clinicId: string, doctorId: string, userId: string, approverName: string) {
    const existing = await this.prisma.medicine.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Medicine with ID '${id}' not found`);
    }

    const updated = await this.prisma.medicine.update({
      where: { id },
      data: {
        verificationStatus: VerificationStatus.ARCHIVED,
      },
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId,
      action: 'MEDICINE_ARCHIVED',
      entityType: 'MEDICINE',
      entityId: id,
      changes: {
        code: existing.code,
        archivedBy: approverName,
      },
    });

    return updated;
  }

  async getHistory(id: string) {
    const logs = await this.prisma.auditLog.findMany({
      where: {
        entityType: 'MEDICINE',
        entityId: id,
      },
      include: {
        user: {
          select: {
            email: true,
            doctor: { select: { fullName: true, qualification: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return logs.map((l) => ({
      ...l,
      timestamp: l.createdAt,
      details: l.changes,
      doctor: l.user?.doctor ? { name: l.user.doctor.fullName } : null,
    }));
  }

  async getStats() {
    const [total, verified, pending, draft, archived, prescribedGroups, distinctPatients] = await Promise.all([
      this.prisma.medicine.count(),
      this.prisma.medicine.count({ where: { verificationStatus: VerificationStatus.VERIFIED } }),
      this.prisma.medicine.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
      this.prisma.medicine.count({ where: { verificationStatus: VerificationStatus.DRAFT } }),
      this.prisma.medicine.count({ where: { verificationStatus: VerificationStatus.ARCHIVED } }),
      this.prisma.prescriptionItem.groupBy({
        by: ['medicineId'],
      }),
      this.prisma.prescriptionItem.findMany({
        distinct: ['prescriptionId'],
        select: {
          prescription: { select: { patientId: true } },
        },
      }),
    ]);

    const uniquePatients = new Set(distinctPatients.map((p) => p.prescription?.patientId).filter(Boolean));

    return {
      total,
      verified,
      pending,
      draft,
      archived,
      prescribedMedicines: prescribedGroups.length,
      totalPrescribedPatients: uniquePatients.size,
    };
  }

  async getPrescribedPatients(medicineId: string, page = 1, limit = 10) {
    const medicine = await this.prisma.medicine.findUnique({
      where: { id: medicineId },
      select: { id: true, englishName: true, tamilName: true, code: true, formulationType: true },
    });

    if (!medicine) {
      throw new NotFoundException(`Medicine with ID '${medicineId}' not found`);
    }

    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      this.prisma.prescriptionItem.count({
        where: { medicineId },
      }),
      this.prisma.prescriptionItem.findMany({
        where: { medicineId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          prescription: {
            include: {
              patient: {
                select: {
                  id: true,
                  patientCode: true,
                  fullName: true,
                  gender: true,
                  age: true,
                  phone: true,
                  email: true,
                  treatmentStatus: true,
                  currentCondition: true,
                },
              },
              consultation: {
                select: {
                  id: true,
                  consultationNumber: true,
                  consultationDate: true,
                  status: true,
                  chiefComplaints: true,
                },
              },
              doctor: {
                select: {
                  id: true,
                  fullName: true,
                  qualification: true,
                },
              },
            },
          },
        },
      }),
    ]);

    const data = items.map((item) => ({
      prescriptionItemId: item.id,
      dosage: item.dosage,
      frequency: item.frequency,
      daysCount: item.daysCount,
      vehicle: item.vehicle,
      intakeTiming: item.intakeTiming,
      instructions: item.instructions,
      prescribedAt: item.createdAt,
      prescriptionId: item.prescription.id,
      prescriptionNumber: item.prescription.prescriptionNumber,
      prescriptionStatus: item.prescription.status,
      prescriptionDate: item.prescription.createdAt,
      doctorNotes: item.prescription.doctorNotes,
      dietAdvice: item.prescription.dietAdvice,
      patient: item.prescription.patient,
      consultation: item.prescription.consultation,
      doctor: item.prescription.doctor,
    }));

    return {
      medicine: {
        ...medicine,
        nameEnglish: medicine.englishName,
        nameTamil: medicine.tamilName,
      },
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }
}
