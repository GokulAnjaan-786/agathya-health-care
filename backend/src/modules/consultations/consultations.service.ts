import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { CdssService } from '../cdss/cdss.service.js';
import { ConsultationStatus, DiagnosisType, PrescriptionStatus, FollowUpStatus, FollowUpPriority } from '@prisma/client';

@Injectable()
export class ConsultationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly cdssService: CdssService,
  ) {}

  private async generateConsultationNumber(): Promise<string> {
    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await this.prisma.consultation.count();
    return `C-${todayStr}-${(count + 1).toString().padStart(3, '0')}`;
  }

  async create(
    clinicId: string,
    doctorId: string,
    data: {
      patientId: string;
      chiefComplaints: string;
      clinicalObservations?: string;
      provisionalDisease?: string;
      clinicalIntelligenceSnapshot?: any;
      naadiNotes?: string;
      tongueExamination?: string;
      vitals?: any;
      symptoms?: {
        symptomId?: string;
        customSymptomName?: string;
        isAbsent?: boolean;
        severity?: number;
        durationDays?: number;
        notes?: string;
      }[];
      diagnosis?: { diseaseId: string; diagnosisType?: DiagnosisType; clinicalNotes?: string };
      prescription?: {
        doctorNotes?: string;
        dietAdvice?: string;
        items: {
          medicineId: string;
          dosage: string;
          frequency: string;
          daysCount: number;
          vehicle: string;
          intakeTiming?: any;
          instructions?: string;
        }[];
      };
      followUp?: {
        scheduledDate: string;
        priority?: FollowUpPriority;
        reason?: string;
      };
    },
    userId?: string,
  ) {
    const consultationNumber = await this.generateConsultationNumber();

    // 1. Deduplicate symptoms cleanly to prevent unique constraint violations
    const rawSymptoms = data.symptoms || [];
    const seenSymptomIds = new Set<string>();
    const seenCustomNames = new Set<string>();
    const validSymptoms: {
      symptomId?: string | null;
      customSymptomName?: string | null;
      isAbsent: boolean;
      severity: number;
      durationDays?: number | null;
      notes?: string | null;
    }[] = [];

    for (const s of rawSymptoms) {
      const isAbsent = Boolean(s.isAbsent);
      const severity = s.severity && s.severity >= 1 && s.severity <= 10 ? s.severity : 5;
      const durationDays = s.durationDays || null;
      const notes = s.notes || null;

      if (s.symptomId) {
        if (!seenSymptomIds.has(s.symptomId)) {
          seenSymptomIds.add(s.symptomId);
          validSymptoms.push({
            symptomId: s.symptomId,
            customSymptomName: null,
            isAbsent,
            severity,
            durationDays,
            notes,
          });
        }
      } else if (s.customSymptomName && s.customSymptomName.trim()) {
        const cleanName = s.customSymptomName.trim();
        if (!seenCustomNames.has(cleanName.toLowerCase())) {
          seenCustomNames.add(cleanName.toLowerCase());
          validSymptoms.push({
            symptomId: null,
            customSymptomName: cleanName,
            isAbsent,
            severity,
            durationDays,
            notes,
          });
        }
      }
    }

    // 2. Compute snapshot if not provided
    let intelligenceSnapshot = data.clinicalIntelligenceSnapshot || null;
    if (!intelligenceSnapshot && validSymptoms.length > 0) {
      const presentSymptomIds = validSymptoms
        .filter((s) => s.symptomId && !s.isAbsent)
        .map((s) => s.symptomId as string);
      const absentSymptomIds = validSymptoms
        .filter((s) => s.symptomId && s.isAbsent)
        .map((s) => s.symptomId as string);
      const customSymptoms = validSymptoms
        .filter((s) => s.customSymptomName)
        .map((s) => ({ name: s.customSymptomName as string, isAbsent: s.isAbsent }));

      const matchResult = await this.cdssService.matchSymptoms(clinicId, doctorId, {
        presentSymptomIds,
        absentSymptomIds,
        customSymptoms,
        patientId: data.patientId,
      });

      intelligenceSnapshot = {
        snapshotId: `SNAP-${Date.now()}`,
        algorithmVersion: '1.0.0-siddha-cdss-deterministic',
        analysisTimestamp: new Date().toISOString(),
        medicalKnowledgeVersion: 'Siddha-AYUSH-v2026.1',
        sourceRecordIds: {
          patientId: data.patientId,
          doctorId,
          presentSymptomIds,
          absentSymptomIds,
          customSymptoms,
        },
        evaluatedSymptoms: {
          presentCount: presentSymptomIds.length,
          absentCount: absentSymptomIds.length,
          customCount: customSymptoms.length,
          total: validSymptoms.length,
        },
        matches: matchResult.matches || [],
        totalMatches: matchResult.totalMatches || 0,
        clinicalDisclaimer: matchResult.clinicalDisclaimer,
      };
    }

    const consultation = await this.prisma.$transaction(async (tx) => {
      const createdConsult = await tx.consultation.create({
        data: {
          clinicId,
          doctorId,
          patientId: data.patientId,
          consultationNumber,
          chiefComplaints: data.chiefComplaints,
          clinicalObservations: data.clinicalObservations,
          provisionalDisease: data.provisionalDisease || null,
          clinicalIntelligenceSnapshot: intelligenceSnapshot,
          naadiNotes: data.naadiNotes,
          tongueExamination: data.tongueExamination,
          vitals: data.vitals,
          status: ConsultationStatus.COMPLETED,
          symptoms:
            validSymptoms.length > 0
              ? {
                  create: validSymptoms.map((s) => ({
                    symptomId: s.symptomId,
                    customSymptomName: s.customSymptomName,
                    isAbsent: s.isAbsent,
                    severity: s.severity,
                    durationDays: s.durationDays,
                    notes: s.notes,
                  })),
                }
              : undefined,
          diagnoses: data.diagnosis
            ? {
                create: {
                  diseaseId: data.diagnosis.diseaseId,
                  diagnosisType: data.diagnosis.diagnosisType || DiagnosisType.PRIMARY,
                  clinicalNotes: data.diagnosis.clinicalNotes,
                },
              }
            : undefined,
        },
        include: {
          diagnoses: { include: { disease: true } },
          symptoms: { include: { symptom: true } },
        },
      });

      if (data.prescription && data.prescription.items.length > 0) {
        const rxCount = await tx.prescription.count();
        const rxNumber = `RX-${new Date().getFullYear()}-${(rxCount + 1001).toString()}`;

        await tx.prescription.create({
          data: {
            consultationId: createdConsult.id,
            patientId: data.patientId,
            doctorId,
            prescriptionNumber: rxNumber,
            status: PrescriptionStatus.APPROVED,
            approvedAt: new Date(),
            doctorNotes: data.prescription.doctorNotes,
            dietAdvice: data.prescription.dietAdvice,
            items: {
              create: data.prescription.items.map((item) => ({
                medicineId: item.medicineId,
                dosage: item.dosage,
                frequency: item.frequency,
                daysCount: item.daysCount,
                vehicle: item.vehicle || 'Warm water',
                intakeTiming: item.intakeTiming || 'AFTER_FOOD',
                instructions: item.instructions,
              })),
            },
          },
        });
      }

      if (data.followUp && data.followUp.scheduledDate) {
        await tx.followUp.create({
          data: {
            consultationId: createdConsult.id,
            patientId: data.patientId,
            doctorId,
            scheduledDate: new Date(data.followUp.scheduledDate),
            status: FollowUpStatus.SCHEDULED,
            priority: data.followUp.priority || FollowUpPriority.NORMAL,
            reason: data.followUp.reason || 'Post-treatment progress review',
          },
        });
      }

      const currentCondition =
        createdConsult.diagnoses[0]?.disease.englishName || data.provisionalDisease;
      await tx.patient.update({
        where: { id: data.patientId },
        data: {
          lastConsultationAt: new Date(),
          currentCondition: currentCondition || undefined,
        },
      });

      return createdConsult;
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId,
      userId: userId || doctorId,
      action: 'CONSULTATION_CONDUCTED',
      entityType: 'CONSULTATION',
      entityId: consultation.id,
      changes: {
        consultationNumber: consultation.consultationNumber,
        patientId: data.patientId,
        diagnosis: consultation.diagnoses[0]?.disease?.englishName,
        evaluatedSymptomsCount: validSymptoms.length,
      },
    });

    return consultation;
  }

  async findAll(clinicId: string, params: { patientId?: string; page?: number; limit?: number }) {
    const { patientId, page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const where: any = { clinicId };
    if (patientId) where.patientId = patientId;

    const [total, consultations] = await Promise.all([
      this.prisma.consultation.count({ where }),
      this.prisma.consultation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { consultationDate: 'desc' },
        include: {
          patient: true,
          doctor: { select: { fullName: true } },
          diagnoses: { include: { disease: true } },
          symptoms: { include: { symptom: true } },
          prescription: { include: { items: { include: { medicine: true } } } },
        },
      }),
    ]);

    return {
      data: consultations,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const consultation = await this.prisma.consultation.findUnique({
      where: { id },
      include: {
        patient: { include: { allergies: true, medicalHistory: true } },
        doctor: true,
        diagnoses: { include: { disease: true } },
        symptoms: { include: { symptom: true } },
        prescription: {
          include: {
            items: {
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
        },
        followUp: true,
      },
    });

    if (!consultation) throw new NotFoundException('Consultation not found');
    return consultation;
  }

  async getClinicalIntelligence(id: string) {
    const consultation = await this.findOne(id);

    // If a snapshot already exists, return it with consultation context
    if (consultation.clinicalIntelligenceSnapshot) {
      return {
        consultation,
        snapshot: consultation.clinicalIntelligenceSnapshot,
      };
    }

    // Dynamic generation if snapshot was not previously persisted
    const symptoms = consultation.symptoms || [];
    const presentSymptomIds = symptoms
      .filter((s) => s.symptomId && !s.isAbsent)
      .map((s) => s.symptomId as string);
    const absentSymptomIds = symptoms
      .filter((s) => s.symptomId && s.isAbsent)
      .map((s) => s.symptomId as string);
    const customSymptoms = symptoms
      .filter((s) => s.customSymptomName)
      .map((s) => ({ name: s.customSymptomName as string, isAbsent: s.isAbsent }));

    const matchResult = await this.cdssService.matchSymptoms(
      consultation.clinicId,
      consultation.doctorId,
      {
        presentSymptomIds,
        absentSymptomIds,
        customSymptoms,
        patientId: consultation.patientId,
        consultationId: consultation.id,
      },
    );

    const snapshot = {
      snapshotId: `SNAP-${Date.now()}`,
      algorithmVersion: '1.0.0-siddha-cdss-deterministic',
      analysisTimestamp: new Date().toISOString(),
      medicalKnowledgeVersion: 'Siddha-AYUSH-v2026.1',
      sourceRecordIds: {
        consultationId: consultation.id,
        patientId: consultation.patientId,
        doctorId: consultation.doctorId,
        presentSymptomIds,
        absentSymptomIds,
        customSymptoms,
      },
      evaluatedSymptoms: {
        presentCount: presentSymptomIds.length,
        absentCount: absentSymptomIds.length,
        customCount: customSymptoms.length,
        total: symptoms.length,
      },
      matches: matchResult.matches || [],
      totalMatches: matchResult.totalMatches || 0,
      clinicalDisclaimer: matchResult.clinicalDisclaimer,
    };

    // Cache snapshot to consultation
    await this.prisma.consultation.update({
      where: { id: consultation.id },
      data: { clinicalIntelligenceSnapshot: snapshot as any },
    });

    return {
      consultation,
      snapshot,
    };
  }
}
