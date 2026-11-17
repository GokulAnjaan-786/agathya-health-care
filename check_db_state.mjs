import { PrismaClient } from './backend/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient();

async function main() {
  const [
    clinics,
    users,
    doctors,
    patients,
    diseases,
    verifiedDiseases,
    symptoms,
    verifiedSymptoms,
    diseaseSymptoms,
    medicines,
    verifiedMedicines,
    diseaseMedicines,
    consultations,
    prescriptions,
    followUps,
    activeFollowUps,
    auditLogs
  ] = await Promise.all([
    prisma.clinic.count(),
    prisma.user.count(),
    prisma.doctor.count(),
    prisma.patient.count(),
    prisma.disease.count(),
    prisma.disease.count({ where: { verificationStatus: 'VERIFIED' } }),
    prisma.symptom.count(),
    prisma.symptom.count({ where: { verificationStatus: 'VERIFIED' } }),
    prisma.diseaseSymptom.count(),
    prisma.medicine.count(),
    prisma.medicine.count({ where: { verificationStatus: 'VERIFIED' } }),
    prisma.diseaseMedicine.count(),
    prisma.consultation.count(),
    prisma.prescription.count(),
    prisma.followUp.count(),
    prisma.followUp.count({ where: { status: 'SCHEDULED' } }),
    prisma.auditLog.count()
  ]);

  const pendingApprovals = (
    await prisma.disease.count({ where: { verificationStatus: 'PENDING' } }) +
    await prisma.symptom.count({ where: { verificationStatus: 'PENDING' } }) +
    await prisma.medicine.count({ where: { verificationStatus: 'PENDING' } })
  );

  console.log('--- DATABASE STATE AUDIT FOR SIDDHA INTELLIGENCE ---');
  console.log({
    clinics,
    users,
    doctors,
    patients,
    diseases: { total: diseases, verified: verifiedDiseases },
    symptoms: { total: symptoms, verified: verifiedSymptoms },
    diseaseSymptoms,
    medicines: { total: medicines, verified: verifiedMedicines },
    diseaseMedicines,
    consultations,
    prescriptions,
    followUps: { total: followUps, activeScheduled: activeFollowUps },
    pendingKnowledgeApprovals: pendingApprovals,
    auditLogs
  });

  // Sample recent activity
  const recentConsultations = await prisma.consultation.findMany({
    take: 3,
    orderBy: { consultationDate: 'desc' },
    select: {
      id: true,
      consultationNumber: true,
      consultationDate: true,
      patient: { select: { fullName: true, patientCode: true } },
      diagnoses: { select: { disease: { select: { englishName: true, tamilName: true } } } }
    }
  });
  console.log('\n--- RECENT CONSULTATIONS ---');
  console.log(JSON.stringify(recentConsultations, null, 2));

  const recentFollowUps = await prisma.followUp.findMany({
    take: 3,
    orderBy: { scheduledDate: 'desc' },
    select: {
      id: true,
      scheduledDate: true,
      status: true,
      patient: { select: { fullName: true, patientCode: true } },
      reason: true
    }
  });
  console.log('\n--- RECENT FOLLOW-UPS ---');
  console.log(JSON.stringify(recentFollowUps, null, 2));

  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

