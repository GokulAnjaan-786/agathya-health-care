import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { FollowUpStatus, FollowUpPriority, TreatmentConditionStatus } from '@prisma/client';

@Injectable()
export class FollowUpsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clinicId: string, params: { status?: FollowUpStatus; page?: number; limit?: number }) {
    const { status, page = 1, limit = 10 } = params;
    const skip = (page - 1) * limit;

    const where: any = { patient: { clinicId } };
    if (status) where.status = status;

    const [total, followUps] = await Promise.all([
      this.prisma.followUp.count({ where }),
      this.prisma.followUp.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledDate: 'asc' },
        include: {
          patient: true,
          doctor: { select: { fullName: true } },
          reviews: { orderBy: { createdAt: 'desc' } },
        },
      }),
    ]);

    return {
      data: followUps,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(clinicId: string, doctorId: string, data: {
    patientId: string;
    scheduledDate: string;
    priority?: FollowUpPriority;
    reason?: string;
    consultationId?: string;
  }) {
    return this.prisma.followUp.create({
      data: {
        patientId: data.patientId,
        doctorId,
        consultationId: data.consultationId,
        scheduledDate: new Date(data.scheduledDate),
        priority: data.priority || FollowUpPriority.NORMAL,
        reason: data.reason,
        status: FollowUpStatus.SCHEDULED,
      },
      include: {
        patient: true,
      },
    });
  }

  async updateStatus(id: string, data: {
    status: FollowUpStatus;
    reviewNotes?: string;
    recoveryPercentage?: number;
    patientCondition?: TreatmentConditionStatus;
  }) {
    const followUp = await this.prisma.followUp.findUnique({ where: { id } });
    if (!followUp) throw new NotFoundException('Follow-up not found');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.followUp.update({
        where: { id },
        data: {
          status: data.status,
          reviewNotes: data.reviewNotes,
        },
      });

      if (data.patientCondition || data.recoveryPercentage !== undefined) {
        await tx.treatmentReview.create({
          data: {
            followUpId: id,
            patientCondition: data.patientCondition || TreatmentConditionStatus.UNDER_TREATMENT,
            recoveryPercentage: data.recoveryPercentage,
            notes: data.reviewNotes,
          },
        });

        if (data.patientCondition) {
          await tx.patient.update({
            where: { id: followUp.patientId },
            data: { treatmentStatus: data.patientCondition },
          });
        }
      }

      return updated;
    });
  }
}

