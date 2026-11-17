import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function snapshot() {
  const counts = {
    clinics: await prisma.clinic.count(),
    users: await prisma.user.count(),
    doctors: await prisma.doctor.count(),
    patients: await prisma.patient.count(),
    diseases: await prisma.disease.count(),
    symptoms: await prisma.symptom.count(),
    medicines: await prisma.medicine.count(),
    consultations: await prisma.consultation.count(),
    prescriptions: await prisma.prescription.count(),
    followUps: await prisma.followUp.count(),
    auditLogs: await prisma.auditLog.count(),
  };

  console.log('=== PRODUCTION DATABASE (siddha_health_db) BASELINE SNAPSHOT ===');
  console.table(counts);

  // Check sequence state
  const seqRes = await prisma.$queryRawUnsafe(`
    SELECT sequence_name, last_value, is_called 
    FROM information_schema.sequences 
    CROSS JOIN LATERAL (SELECT last_value, is_called FROM patient_code_seq) s
    WHERE sequence_name = 'patient_code_seq';
  `);
  console.log('Sequence Status:', seqRes);

  await prisma.$disconnect();
  return counts;
}

snapshot().catch(err => {
  console.error(err);
  process.exit(1);
});

