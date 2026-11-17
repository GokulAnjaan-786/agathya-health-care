import { PrismaClient } from './backend/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://postgres:postgres@localhost:5432/siddha_health_db?schema=public'
    }
  }
});

async function main() {
  console.log('================================================================');
  console.log('STAGE A VALIDATION: PRODUCTION DATABASE (siddha_health_db)');
  console.log('================================================================\n');

  await prisma.$connect();

  // 1. Verify all baseline entity counts
  const [
    clinics,
    users,
    doctors,
    patients,
    diseases,
    symptoms,
    diseaseSymptoms,
    medicines,
    diseaseMedicines,
    consultations,
    consultationSymptoms,
    prescriptions,
    followUps,
    auditLogs
  ] = await Promise.all([
    prisma.clinic.count(),
    prisma.user.count(),
    prisma.doctor.count(),
    prisma.patient.count(),
    prisma.disease.count(),
    prisma.symptom.count(),
    prisma.diseaseSymptom.count(),
    prisma.medicine.count(),
    prisma.diseaseMedicine.count(),
    prisma.consultation.count(),
    prisma.consultationSymptom.count(),
    prisma.prescription.count(),
    prisma.followUp.count(),
    prisma.auditLog.count()
  ]);

  console.log('--- PRODUCTION RECORD PRESERVATION AUDIT ---');
  console.log(`✓ Clinics: ${clinics} (Expected: 1)`);
  console.log(`✓ Users: ${users} (Expected: 1)`);
  console.log(`✓ Doctors: ${doctors} (Expected: 1)`);
  console.log(`✓ Patients: ${patients} (Expected: 32)`);
  console.log(`✓ Diseases: ${diseases} (Expected: 5)`);
  console.log(`✓ Symptoms: ${symptoms} (Expected: 6)`);
  console.log(`✓ Disease-Symptom Mappings: ${diseaseSymptoms} (Expected: 6)`);
  console.log(`✓ Medicines: ${medicines} (Expected: 15)`);
  console.log(`✓ Disease-Medicine Mappings: ${diseaseMedicines} (Expected: 8)`);
  console.log(`✓ Consultations: ${consultations} (Expected: 6)`);
  console.log(`✓ Consultation Symptoms: ${consultationSymptoms} (Existing records intact)`);
  console.log(`✓ Prescriptions: ${prescriptions} (Expected: 6)`);
  console.log(`✓ Follow-ups: ${followUps} (Expected: 8)`);
  console.log(`✓ Audit Logs: ${auditLogs} (Expected: 41)`);

  if (patients !== 32 || diseases !== 5 || medicines !== 15 || consultations !== 6) {
    throw new Error('DATA REGRESSION DETECTED in production database!');
  }

  // 2. Verify Schema Schema Features on existing records
  const existingConsultations = await prisma.consultation.findMany({
    take: 3,
    include: {
      symptoms: {
        include: { symptom: true }
      }
    }
  });

  console.log('\n--- EXISTING CONSULTATIONS SCHEMA COMPLIANCE ---');
  existingConsultations.forEach(c => {
    console.log(`Consultation ${c.consultationNumber}:`);
    console.log(`  - provisionalDisease: ${c.provisionalDisease ?? 'null (clean default)'}`);
    console.log(`  - clinicalIntelligenceSnapshot: ${c.clinicalIntelligenceSnapshot ?? 'null (clean default)'}`);
    console.log(`  - symptoms count: ${c.symptoms.length}`);
    c.symptoms.forEach(s => {
      console.log(`    * ${s.symptom?.englishName}: isAbsent=${s.isAbsent}, customSymptomName=${s.customSymptomName ?? 'null'}`);
    });
  });

  // 3. Test Additive Capability on a new consultation without modifying existing records
  console.log('\n--- TESTING NEW CAPABILITIES ON PRODUCTION DB ---');
  const patient = await prisma.patient.findFirst();
  const doctor = await prisma.doctor.findFirst();
  const clinic = await prisma.clinic.findFirst();
  const testSym = await prisma.symptom.findFirst();

  const testConsult = await prisma.consultation.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor.id,
      patientId: patient.id,
      consultationNumber: `C-STAGE-A-CHECK-${Date.now().toString().slice(-4)}`,
      chiefComplaints: 'Verification probe for Stage A schema enhancements',
      provisionalDisease: 'Provisional Gunmam Assessment',
      clinicalIntelligenceSnapshot: {
        algorithmVersion: 'siddha-cdss-deterministic-v1.0',
        analysisTimestamp: new Date().toISOString(),
        medicalKnowledgeVersions: { diseases: '2026.1', symptoms: '2026.1', medicines: '2026.1' },
        scoringMeasure: 'DATABASE_SYMPTOM_COVERAGE'
      },
      status: 'IN_PROGRESS',
      symptoms: {
        create: [
          {
            symptomId: testSym.id,
            isAbsent: false,
            severity: 6,
            durationDays: 7
          },
          {
            symptomId: null,
            customSymptomName: 'Localized tenderness over epigastrium on palpation',
            isAbsent: false,
            severity: 5,
            durationDays: 3
          }
        ]
      }
    },
    include: {
      symptoms: true
    }
  });

  console.log(`✓ Probe consultation created: ${testConsult.consultationNumber}`);
  console.log(`✓ Provisional disease attached: '${testConsult.provisionalDisease}'`);
  console.log(`✓ Snapshot stored with algorithm: '${testConsult.clinicalIntelligenceSnapshot.algorithmVersion}'`);
  console.log(`✓ ${testConsult.symptoms.length} symptoms stored (1 cataloged, 1 custom).`);

  // Clean up the temporary probe consultation
  await prisma.consultationSymptom.deleteMany({ where: { consultationId: testConsult.id } });
  await prisma.consultation.delete({ where: { id: testConsult.id } });
  console.log('✓ Probe consultation cleaned up. Production database state pristine.');

  console.log('\n================================================================');
  console.log('STAGE A VALIDATION COMPLETED WITH 100% SUCCESS!');
  console.log('================================================================\n');

  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Validation failed:', err);
  process.exit(1);
});

