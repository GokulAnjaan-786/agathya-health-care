import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getMetrics(clinicId: string) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date(today);
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const [
      totalPatients,
      priorPatients,
      todayConsultations,
      priorConsultations,
      diseasesCount,
      medicinesCount,
    ] = await Promise.all([
      this.prisma.patient.count({ where: { clinicId } }),
      this.prisma.patient.count({ where: { clinicId, createdAt: { lt: thirtyDaysAgo } } }),
      this.prisma.consultation.count({
        where: {
          clinicId,
          consultationDate: { gte: today },
        },
      }),
      this.prisma.consultation.count({
        where: {
          clinicId,
          consultationDate: { gte: thirtyDaysAgo, lt: today },
        },
      }),
      this.prisma.disease.count({ where: { verificationStatus: 'VERIFIED' } }),
      this.prisma.medicine.count({ where: { verificationStatus: 'VERIFIED' } }),
    ]);

    // Real trend percentage calculation
    const patientGrowth = priorPatients > 0 ? Math.round(((totalPatients - priorPatients) / priorPatients) * 100) : 0;
    const patientChange = patientGrowth > 0 ? `+${patientGrowth}%` : `${patientGrowth}%`;

    return {
      totalPatients: {
        value: totalPatients,
        change: totalPatients > 0 ? patientChange : undefined,
        isPositive: patientGrowth >= 0,
      },
      todayConsultations: {
        value: todayConsultations,
        change: todayConsultations > 0 ? `+${todayConsultations}` : undefined,
        isPositive: true,
      },
      diseasesCount: {
        value: diseasesCount,
      },
      medicinesCount: {
        value: medicinesCount,
      },
    };
  }

  async getConsultationTrend(clinicId: string, days: number = 30) {
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const consultations = await this.prisma.consultation.findMany({
      where: {
        clinicId,
        consultationDate: { gte: startDate },
      },
      select: {
        consultationDate: true,
      },
      orderBy: {
        consultationDate: 'asc',
      },
    });

    // Generate dynamic intervals ending at current date
    const dateCounts: Record<string, number> = {};
    const intervalStep = Math.max(1, Math.floor(days / 10));

    for (let i = 0; i <= days; i += intervalStep) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const label = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      dateCounts[label] = 0;
    }

    consultations.forEach((c) => {
      const label = c.consultationDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
      if (dateCounts[label] !== undefined) {
        dateCounts[label] = (dateCounts[label] || 0) + 1;
      }
    });

    return Object.entries(dateCounts).map(([date, count]) => ({
      date,
      consultations: count,
    }));
  }

  async getPatientOverview(clinicId: string) {
    const patients = await this.prisma.patient.groupBy({
      by: ['treatmentStatus'],
      where: { clinicId },
      _count: { id: true },
    });

    const total = patients.reduce((acc, curr) => acc + curr._count.id, 0);

    const statusMap: Record<string, { label: string; color: string }> = {
      UNDER_TREATMENT: { label: 'Under Treatment', color: '#103D2F' },
      FOLLOW_UP: { label: 'Follow-up', color: '#16834A' },
      RECOVERED: { label: 'Recovered', color: '#48BB78' },
      NEW: { label: 'New', color: '#D69E2E' },
    };

    const breakdown = ['UNDER_TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'NEW'].map((statusKey) => {
      const found = patients.find((p) => p.treatmentStatus === statusKey);
      const count = found ? found._count.id : 0;
      const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
      return {
        status: statusKey,
        label: statusMap[statusKey].label,
        count,
        percentage,
        color: statusMap[statusKey].color,
      };
    });

    return {
      total,
      breakdown,
    };
  }

  async getTodaySchedule(clinicId: string) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const followUps = await this.prisma.followUp.findMany({
      where: {
        scheduledDate: {
          gte: today,
          lt: tomorrow,
        },
        patient: { clinicId },
      },
      include: {
        patient: true,
      },
      orderBy: { scheduledDate: 'asc' },
    });

    const todayConsultations = await this.prisma.consultation.findMany({
      where: {
        clinicId,
        consultationDate: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        patient: true,
        diagnoses: { include: { disease: true } },
      },
      orderBy: { consultationDate: 'asc' },
    });

    const scheduleItems = [
      ...followUps.map((fu) => ({
        id: fu.id,
        time: fu.scheduledDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        patientName: fu.patient.fullName,
        type: 'Follow-up',
        condition: fu.patient.currentCondition || 'Clinical Review',
        status: fu.status === 'COMPLETED' ? 'COMPLETED' : 'SCHEDULED',
        accentColor: '#16834A',
      })),
      ...todayConsultations.map((c) => ({
        id: c.id,
        time: c.consultationDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        patientName: c.patient.fullName,
        type: 'Consultation',
        condition: c.diagnoses[0]?.disease.englishName || c.patient.currentCondition || 'General Intake',
        status: c.status,
        accentColor: '#103D2F',
      })),
    ];

    // Strictly returns actual schedule (empty array if none today)
    return scheduleItems;
  }

  async getRecentConsultations(clinicId: string, limit: number = 5) {
    const consultations = await this.prisma.consultation.findMany({
      where: { clinicId },
      include: {
        patient: true,
        diagnoses: {
          include: { disease: true },
        },
      },
      orderBy: { consultationDate: 'desc' },
      take: limit,
    });

    return consultations.map((c) => ({
      id: c.id,
      patientId: c.patient.patientCode,
      patientName: c.patient.fullName,
      age: c.patient.age,
      gender: c.patient.gender === 'FEMALE' ? 'F' : c.patient.gender === 'MALE' ? 'M' : 'O',
      condition: c.diagnoses[0]?.disease.englishName || c.patient.currentCondition || 'General Consultation',
      treatmentStatus: c.patient.treatmentStatus,
      date: c.consultationDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    }));
  }

  async getPendingFollowups(clinicId: string, limit: number = 5) {
    const followUps = await this.prisma.followUp.findMany({
      where: {
        patient: { clinicId },
        status: 'SCHEDULED',
      },
      include: {
        patient: true,
      },
      orderBy: { scheduledDate: 'asc' },
      take: limit,
    });

    return followUps.map((fu) => ({
      id: fu.id,
      patientId: fu.patient.id,
      patientCode: fu.patient.patientCode,
      patientName: fu.patient.fullName,
      gender: fu.patient.gender,
      dueDate: fu.scheduledDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      dueTimestamp: fu.scheduledDate,
      reason: fu.reason,
      priority: fu.priority,
    }));
  }
}
