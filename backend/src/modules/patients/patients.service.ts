import { Injectable, NotFoundException, ConflictException, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { TreatmentConditionStatus } from '@prisma/client';

@Injectable()
export class PatientsService implements OnModuleInit {
  private readonly logger = new Logger(PatientsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async onModuleInit() {
    await this.initPatientCodeSequence();
  }

  async initPatientCodeSequence(): Promise<void> {
    try {
      await this.prisma.$executeRawUnsafe(`
        CREATE SEQUENCE IF NOT EXISTS patient_code_seq START WITH 1001;
      `);

      const patients = await this.prisma.patient.findMany({
        select: { patientCode: true },
      });

      const nums = patients
        .map((p) => (p.patientCode.startsWith('P-') ? parseInt(p.patientCode.slice(2), 10) : 0))
        .filter((n) => !isNaN(n) && n > 0);

      const maxNum = nums.length > 0 ? Math.max(...nums) : 1000;
      const targetSeqVal = Math.max(maxNum, 1000);

      await this.prisma.$executeRawUnsafe(`
        SELECT setval('patient_code_seq', ${targetSeqVal}, true);
      `);

      this.logger.log(`Initialized patient_code_seq at current max: ${targetSeqVal}`);
    } catch (err: any) {
      this.logger.error(`Error initializing patient_code_seq: ${err.message}`);
    }
  }

  async generateNextPatientCode(): Promise<string> {
    try {
      const result: any = await this.prisma.$queryRawUnsafe(`
        SELECT nextval('patient_code_seq') as seq_val;
      `);
      const nextNum = result[0]?.seq_val;
      return `P-${nextNum}`;
    } catch (err: any) {
      this.logger.warn(`Sequence query failed, using safe table scan fallback: ${err.message}`);
      const patients = await this.prisma.patient.findMany({ select: { patientCode: true } });
      const nums = patients
        .map((p) => (p.patientCode.startsWith('P-') ? parseInt(p.patientCode.slice(2), 10) : 0))
        .filter((n) => !isNaN(n));
      const maxNum = nums.length > 0 ? Math.max(...nums) : 1000;
      return `P-${maxNum + 1}`;
    }
  }

  private calculateAge(dob: Date): number {
    const diffMs = Date.now() - dob.getTime();
    const ageDt = new Date(diffMs);
    return Math.abs(ageDt.getUTCFullYear() - 1970);
  }

  async create(clinicId: string, dto: CreatePatientDto, userId?: string) {
    const dob = new Date(dto.dateOfBirth);
    const age = this.calculateAge(dob);

    const patient = await this.prisma.$transaction(async (tx) => {
      let patientCode: string;
      let attempts = 0;
      const maxAttempts = 3;

      while (attempts < maxAttempts) {
        attempts++;
        patientCode = await this.generateNextPatientCode();

        const exists = await tx.patient.findUnique({
          where: { patientCode },
          select: { id: true },
        });

        if (!exists) {
          try {
            return await tx.patient.create({
              data: {
                clinicId,
                patientCode,
                fullName: dto.fullName,
                dateOfBirth: dob,
                age,
                gender: dto.gender,
                phone: dto.phone,
                email: dto.email,
                address: dto.address,
                bloodGroup: dto.bloodGroup,
                currentCondition: dto.currentCondition,
                treatmentStatus: dto.treatmentStatus || TreatmentConditionStatus.NEW,
                additionalNotes: dto.additionalNotes,
                allergies:
                  dto.allergies && dto.allergies.length > 0
                    ? {
                        create: dto.allergies.map((a) => ({
                          allergen: a.allergen,
                          reaction: a.reaction,
                          severity: a.severity,
                        })),
                      }
                    : undefined,
                medicalHistory:
                  dto.medicalHistory && dto.medicalHistory.length > 0
                    ? {
                        create: dto.medicalHistory.map((m) => ({
                          conditionName: m.conditionName,
                          diagnosisYear: m.diagnosisYear,
                          notes: m.notes,
                        })),
                      }
                    : undefined,
              },
              include: {
                allergies: true,
                medicalHistory: true,
              },
            });
          } catch (createErr: any) {
            if (createErr.code === 'P2002' && attempts < maxAttempts) {
              continue;
            }
            throw createErr;
          }
        }
      }

      throw new ConflictException('Failed to allocate a unique patient identifier. Please try again.');
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId,
      action: 'PATIENT_REGISTERED',
      entityType: 'PATIENT',
      entityId: patient.id,
      changes: { patientCode: patient.patientCode, fullName: patient.fullName },
    });

    return patient;
  }

  async findAll(
    clinicId: string,
    params: {
      query?: string;
      status?: TreatmentConditionStatus;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const { query, status, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = params;
    const skip = (page - 1) * limit;

    const where: any = { clinicId };

    if (query) {
      where.OR = [
        { fullName: { contains: query, mode: 'insensitive' } },
        { patientCode: { contains: query, mode: 'insensitive' } },
        { phone: { contains: query, mode: 'insensitive' } },
        { currentCondition: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (status) {
      where.treatmentStatus = status;
    }

    const [total, patients] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          consultations: {
            take: 1,
            orderBy: { consultationDate: 'desc' },
            select: { id: true, consultationDate: true, chiefComplaints: true },
          },
        },
      }),
    ]);

    return {
      data: patients.map((p) => ({
        id: p.id,
        patientCode: p.patientCode,
        fullName: p.fullName,
        age: p.age,
        gender: p.gender === 'FEMALE' ? 'F' : p.gender === 'MALE' ? 'M' : 'O',
        phone: p.phone,
        email: p.email,
        bloodGroup: p.bloodGroup,
        currentCondition: p.currentCondition,
        treatmentStatus: p.treatmentStatus,
        lastConsultationAt: p.consultations[0]?.consultationDate || p.lastConsultationAt,
        createdAt: p.createdAt,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, userId?: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      include: {
        allergies: true,
        medicalHistory: true,
        consultations: {
          orderBy: { consultationDate: 'desc' },
          include: {
            doctor: { select: { fullName: true, qualification: true } },
            diagnoses: { include: { disease: true } },
            symptoms: { include: { symptom: true } },
            prescription: {
              include: {
                items: {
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
            },
          },
        },
        prescriptions: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: { include: { medicine: true } },
            doctor: { select: { fullName: true } },
          },
        },
        followUps: {
          orderBy: { scheduledDate: 'desc' },
          include: {
            reviews: true,
          },
        },
      },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    // Record audit event for PHI access
    await this.auditLogs.log({
      clinicId: patient.clinicId,
      userId,
      action: 'PATIENT_RECORD_ACCESSED',
      entityType: 'PATIENT',
      entityId: patient.id,
    });

    return patient;
  }

  async update(id: string, dto: Partial<CreatePatientDto>, userId?: string) {
    const existing = await this.prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Patient with ID ${id} not found`);
    }

    const data: any = { ...dto };
    if (dto.dateOfBirth) {
      const dob = new Date(dto.dateOfBirth);
      data.dateOfBirth = dob;
      data.age = this.calculateAge(dob);
    }
    delete data.allergies;
    delete data.medicalHistory;

    const updated = await this.prisma.patient.update({
      where: { id },
      data,
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId: existing.clinicId,
      userId,
      action: 'PATIENT_UPDATED',
      entityType: 'PATIENT',
      entityId: id,
      changes: dto,
    });

    return updated;
  }
}
