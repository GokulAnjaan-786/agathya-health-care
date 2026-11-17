import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(clinicId: string) {
    const now = new Date();

    const [followUps, pendingDiseases, pendingMedicines, pendingSymptoms] = await Promise.all([
      this.prisma.followUp.findMany({
        where: {
          patient: { clinicId },
          status: 'SCHEDULED',
        },
        include: {
          patient: {
            select: {
              fullName: true,
              patientCode: true,
            },
          },
        },
        orderBy: { scheduledDate: 'asc' },
        take: 10,
      }),
      this.prisma.disease.findMany({
        where: { verificationStatus: 'PENDING' },
        select: { id: true, englishName: true, code: true, createdAt: true },
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.medicine.findMany({
        where: { verificationStatus: 'PENDING' },
        select: { id: true, englishName: true, code: true, createdAt: true },
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.symptom.findMany({
        where: { verificationStatus: 'PENDING' },
        select: { id: true, englishName: true, code: true, createdAt: true },
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const items: any[] = [];

    // Follow-ups notifications
    followUps.forEach((fu) => {
      const isOverdue = new Date(fu.scheduledDate) < now;
      const formattedDate = fu.scheduledDate.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      items.push({
        id: `fu-${fu.id}`,
        type: 'FOLLOW_UP',
        title: `Follow-up Due: ${fu.patient.fullName} (${fu.patient.patientCode})`,
        description: fu.reason || 'Clinical treatment progress review',
        timestamp: fu.scheduledDate,
        dateFormatted: formattedDate,
        link: `/follow-ups`,
        severity: isOverdue ? 'urgent' : 'warning',
      });
    });

    // Medical verification notifications
    pendingDiseases.forEach((d) => {
      items.push({
        id: `dis-${d.id}`,
        type: 'MEDICAL_APPROVAL',
        title: `Pending Disease: ${d.englishName}`,
        description: `Imported disease [${d.code}] awaiting practitioner verification`,
        timestamp: d.createdAt,
        dateFormatted: d.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        link: `/medical-database/diseases`,
        severity: 'info',
      });
    });

    pendingMedicines.forEach((m) => {
      items.push({
        id: `med-${m.id}`,
        type: 'MEDICAL_APPROVAL',
        title: `Pending Medicine: ${m.englishName}`,
        description: `Imported formulation [${m.code}] awaiting practitioner verification`,
        timestamp: m.createdAt,
        dateFormatted: m.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        link: `/medical-database/medicines`,
        severity: 'info',
      });
    });

    pendingSymptoms.forEach((s) => {
      items.push({
        id: `sym-${s.id}`,
        type: 'MEDICAL_APPROVAL',
        title: `Pending Symptom: ${s.englishName}`,
        description: `Imported clinical symptom [${s.code}] awaiting verification`,
        timestamp: s.createdAt,
        dateFormatted: s.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        link: `/medical-database/symptoms`,
        severity: 'info',
      });
    });

    const pendingApprovalsCount =
      pendingDiseases.length + pendingMedicines.length + pendingSymptoms.length;

    return {
      totalCount: items.length,
      upcomingFollowUpsCount: followUps.length,
      pendingApprovalsCount,
      items,
    };
  }
}

