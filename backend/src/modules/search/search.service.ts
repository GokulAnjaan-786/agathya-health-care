import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async globalSearch(clinicId: string, query: string) {
    const q = (query || '').trim();
    if (q.length < 2) {
      return {
        query: q,
        total: 0,
        patients: [],
        diseases: [],
        medicines: [],
        symptoms: [],
        consultations: [],
      };
    }

    const [patients, diseases, medicines, symptoms, consultations] = await Promise.all([
      // 1. Patients search
      this.prisma.patient.findMany({
        where: {
          clinicId,
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { patientCode: { contains: q, mode: 'insensitive' } },
            { phone: { contains: q } },
          ],
        },
        select: {
          id: true,
          patientCode: true,
          fullName: true,
          phone: true,
          gender: true,
          age: true,
          treatmentStatus: true,
          currentCondition: true,
        },
        take: 5,
        orderBy: { fullName: 'asc' },
      }),

      // 2. Diseases search
      this.prisma.disease.findMany({
        where: {
          OR: [
            { englishName: { contains: q, mode: 'insensitive' } },
            { tamilName: { contains: q, mode: 'insensitive' } },
            { code: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          code: true,
          englishName: true,
          tamilName: true,
          verificationStatus: true,
        },
        take: 5,
        orderBy: { englishName: 'asc' },
      }),

      // 3. Medicines search
      this.prisma.medicine.findMany({
        where: {
          OR: [
            { englishName: { contains: q, mode: 'insensitive' } },
            { tamilName: { contains: q, mode: 'insensitive' } },
            { code: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          code: true,
          englishName: true,
          tamilName: true,
          formulationType: true,
          verificationStatus: true,
        },
        take: 5,
        orderBy: { englishName: 'asc' },
      }),

      // 4. Symptoms search
      this.prisma.symptom.findMany({
        where: {
          OR: [
            { englishName: { contains: q, mode: 'insensitive' } },
            { tamilName: { contains: q, mode: 'insensitive' } },
            { code: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          code: true,
          englishName: true,
          tamilName: true,
          description: true,
          verificationStatus: true,
        },
        take: 5,
        orderBy: { englishName: 'asc' },
      }),

      // 5. Consultations search (by patient name or code)
      this.prisma.consultation.findMany({
        where: {
          clinicId,
          patient: {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { patientCode: { contains: q, mode: 'insensitive' } },
            ],
          },
        },
        include: {
          patient: {
            select: {
              fullName: true,
              patientCode: true,
            },
          },
          diagnoses: {
            include: {
              disease: {
                select: { englishName: true },
              },
            },
          },
        },
        take: 5,
        orderBy: { consultationDate: 'desc' },
      }),
    ]);

    const formattedConsultations = consultations.map((c) => ({
      id: c.id,
      patientCode: c.patient.patientCode,
      patientName: c.patient.fullName,
      condition: c.diagnoses[0]?.disease?.englishName || 'Consultation Record',
      status: c.status,
      date: c.consultationDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    }));

    const total =
      patients.length +
      diseases.length +
      medicines.length +
      symptoms.length +
      formattedConsultations.length;

    return {
      query: q,
      total,
      patients,
      diseases,
      medicines,
      symptoms,
      consultations: formattedConsultations,
    };
  }
}
