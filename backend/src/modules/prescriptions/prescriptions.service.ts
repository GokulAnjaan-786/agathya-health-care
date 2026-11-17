import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { AuditLogsService } from '../audit-logs/audit-logs.service.js';
import { PrescriptionStatus } from '@prisma/client';

@Injectable()
export class PrescriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async findAll(clinicId: string, params: { patientId?: string; page?: number; limit?: number }) {
    const { patientId, page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const where: any = { patient: { clinicId } };
    if (patientId) where.patientId = patientId;

    const [total, prescriptions] = await Promise.all([
      this.prisma.prescription.count({ where }),
      this.prisma.prescription.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          patient: true,
          doctor: { select: { fullName: true, qualification: true, registrationNumber: true } },
          items: {
            include: {
              medicine: true,
            },
          },
        },
      }),
    ]);

    return {
      data: prescriptions,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const prescription = await this.prisma.prescription.findUnique({
      where: { id },
      include: {
        patient: { include: { clinic: true, allergies: true } },
        doctor: true,
        consultation: {
          include: {
            diagnoses: { include: { disease: true } },
          },
        },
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
    });

    if (!prescription) throw new NotFoundException('Prescription not found');
    return prescription;
  }

  async approve(id: string, doctorId: string, userId?: string) {
    const rx = await this.prisma.prescription.update({
      where: { id },
      data: {
        status: PrescriptionStatus.APPROVED,
        approvedAt: new Date(),
        doctorId,
      },
      include: {
        patient: { select: { clinicId: true, fullName: true, patientCode: true } },
      },
    });

    // Record audit event
    await this.auditLogs.log({
      clinicId: rx.patient?.clinicId,
      userId,
      action: 'PRESCRIPTION_APPROVED',
      entityType: 'PRESCRIPTION',
      entityId: id,
      changes: {
        prescriptionNumber: rx.prescriptionNumber,
        patientCode: rx.patient?.patientCode,
        status: PrescriptionStatus.APPROVED,
      },
    });

    return rx;
  }
}
