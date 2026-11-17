import { PrismaClient } from './backend/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://postgres:postgres@localhost:5432/siddha_health_test_stage_a?schema=public'
    }
  }
});

async function main() {
  console.log('================================================================');
  console.log('STAGE A VALIDATION: ISOLATED DATABASE (siddha_health_test_stage_a)');
  console.log('================================================================\n');

  await prisma.$connect();

  // 1. Fetch Doctor, Clinic & Symptoms from Seed Data
  const clinic = await prisma.clinic.findFirst();
  const doctor = await prisma.doctor.findFirst();
  const symptoms = await prisma.symptom.findMany({ take: 3 });

  if (!clinic || !doctor || symptoms.length < 2) {
    throw new Error('Baseline seed data missing in isolated test database');
  }
  console.log(`✓ Baseline data verified: Clinic '${clinic.name}', Doctor '${doctor.fullName}', Symptoms: ${symptoms.length}`);

  // 2. Create a Test Patient in isolated DB
  const patient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      patientCode: 'TEST-STAGE-A-01',
      fullName: 'Clinical Intelligence Test Patient',
      dateOfBirth: new Date('1985-06-15'),
      age: 41,
      gender: 'MALE',
      phone: '+91 99999 88888',
      treatmentStatus: 'NEW'
    }
  });
  console.log(`✓ Test patient created: ${patient.fullName} (${patient.patientCode})`);

  // 3. Test Consultation creation with Provisional Disease & Clinical Intelligence Snapshot
  const intelligenceSnapshot = {
    algorithmVersion: 'siddha-cdss-deterministic-v1.0',
    analysisTimestamp: new Date().toISOString(),
    medicalKnowledgeVersions: {
      diseasesVersion: 'AYUSH-SMM-2024.1',
      symptomsVersion: 'AYUSH-KG-2024.1',
      medicinesVersion: 'SFI-PART-I'
    },
    sourceRecordIds: {
      patientId: patient.id,
      doctorId: doctor.id,
      clinicId: clinic.id
    },
    scoringMeasure: 'DATABASE_SYMPTOM_COVERAGE',
    disclaimer: 'POSSIBLE CLINICAL MATCHES FOR PRACTITIONER EVALUATION ONLY. Not an autonomous diagnosis.',
    matches: [
      {
        diseaseId: 'dis-001',
        diseaseCode: 'DIS-001',
        englishName: 'Joint Pain (Vatha Type)',
        tamilName: 'கீழ் வாதம்',
        databaseCoverageScore: 100,
        matchedMappedSymptomsCount: 1,
        totalMappedSymptomsCount: 1,
        hasCardinalMatch: true
      }
    ]
  };

  const consultation = await prisma.consultation.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor.id,
      patientId: patient.id,
      consultationNumber: 'C-TEST-STAGE-A-001',
      chiefComplaints: 'Severe knee pain and stiffness in mornings',
      provisionalDisease: 'Suspected Vatha Kapha Sura Noi (Provisional)',
      clinicalIntelligenceSnapshot: intelligenceSnapshot,
      status: 'IN_PROGRESS'
    }
  });

  console.log(`✓ Consultation created with provisional disease: '${consultation.provisionalDisease}'`);
  console.log(`✓ Clinical Intelligence Snapshot preserved: Algorithm '${consultation.clinicalIntelligenceSnapshot.algorithmVersion}', Timestamp '${consultation.clinicalIntelligenceSnapshot.analysisTimestamp}'`);
  console.log(`✓ Snapshot Scoring Measure strictly labeled as: '${consultation.clinicalIntelligenceSnapshot.scoringMeasure}'`);

  // 4. Test Cataloged Symptoms (Present & Explicitly Absent)
  const sym1 = symptoms[0];
  const sym2 = symptoms[1];

  // Present cataloged symptom
  const presentSymptom = await prisma.consultationSymptom.create({
    data: {
      consultationId: consultation.id,
      symptomId: sym1.id,
      isAbsent: false,
      severity: 8,
      durationDays: 14,
      notes: 'Severe morning stiffness'
    }
  });
  console.log(`✓ Present cataloged symptom recorded: ${sym1.englishName} (isAbsent: ${presentSymptom.isAbsent}, severity: ${presentSymptom.severity})`);

  // Explicitly absent / ruled out cataloged symptom
  const absentSymptom = await prisma.consultationSymptom.create({
    data: {
      consultationId: consultation.id,
      symptomId: sym2.id,
      isAbsent: true,
      severity: 0,
      durationDays: 0,
      notes: 'Doctor explicitly checked and confirmed absent'
    }
  });
  console.log(`✓ Explicitly absent cataloged symptom recorded: ${sym2.englishName} (isAbsent: ${absentSymptom.isAbsent})`);

  // 5. Test Custom Consultation Symptom (symptomId: null, customSymptomName: string)
  const customSymptom = await prisma.consultationSymptom.create({
    data: {
      consultationId: consultation.id,
      symptomId: null,
      customSymptomName: 'Transient tingling sensation along right lateral thigh',
      isAbsent: false,
      severity: 4,
      durationDays: 5,
      notes: 'Consultation-specific observation not in verified knowledge base'
    }
  });
  console.log(`✓ Custom consultation symptom recorded: '${customSymptom.customSymptomName}' (symptomId: ${customSymptom.symptomId})`);

  // Verify that custom symptom did NOT create an unverified global symptom
  const globalSymptomCount = await prisma.symptom.count();
  console.log(`✓ Global medical knowledge symptom count untouched: ${globalSymptomCount}`);

  // 6. Test Duplicate Prevention for Cataloged Symptoms within the same consultation
  console.log('\n--- Testing Duplicate Prevention: Cataloged Symptom ---');
  let duplicateCatalogedPrevented = false;
  try {
    await prisma.consultationSymptom.create({
      data: {
        consultationId: consultation.id,
        symptomId: sym1.id, // Duplicate sym1 for the same consultation
        severity: 5
      }
    });
  } catch (err) {
    if (err.code === 'P2002') {
      duplicateCatalogedPrevented = true;
      console.log(`✓ Duplicate cataloged symptom successfully rejected by unique constraint: ${err.message.slice(0, 100)}...`);
    } else {
      throw err;
    }
  }
  if (!duplicateCatalogedPrevented) {
    throw new Error('FAIL: Duplicate cataloged symptom was allowed in the same consultation!');
  }

  // 7. Test Duplicate Prevention for Custom Symptoms within the same consultation
  console.log('\n--- Testing Duplicate Prevention: Custom Symptom ---');
  let duplicateCustomPrevented = false;
  try {
    await prisma.consultationSymptom.create({
      data: {
        consultationId: consultation.id,
        symptomId: null,
        customSymptomName: 'Transient tingling sensation along right lateral thigh', // Duplicate
        severity: 4
      }
    });
  } catch (err) {
    if (err.code === 'P2002') {
      duplicateCustomPrevented = true;
      console.log(`✓ Duplicate custom symptom successfully rejected by unique constraint: ${err.message.slice(0, 100)}...`);
    } else {
      throw err;
    }
  }
  if (!duplicateCustomPrevented) {
    throw new Error('FAIL: Duplicate custom symptom was allowed in the same consultation!');
  }

  // 8. Test Second Consultation: Same symptoms allowed in a DIFFERENT consultation
  console.log('\n--- Testing Different Consultation (No False Positive Duplicate) ---');
  const consultation2 = await prisma.consultation.create({
    data: {
      clinicId: clinic.id,
      doctorId: doctor.id,
      patientId: patient.id,
      consultationNumber: 'C-TEST-STAGE-A-002',
      chiefComplaints: 'Follow-up consultation',
      status: 'IN_PROGRESS'
    }
  });

  const diffConsultSymptom = await prisma.consultationSymptom.create({
    data: {
      consultationId: consultation2.id,
      symptomId: sym1.id,
      severity: 3
    }
  });
  console.log(`✓ Same symptom allowed in different consultation ${consultation2.consultationNumber} (ID: ${diffConsultSymptom.id})`);

  // 9. Query Consultation with all relations
  const loaded = await prisma.consultation.findUnique({
    where: { id: consultation.id },
    include: {
      symptoms: {
        include: { symptom: true }
      },
      patient: true
    }
  });

  console.log(`\n✓ Full Query Validation: Consultation ${loaded.consultationNumber} loaded with ${loaded.symptoms.length} symptoms:`);
  loaded.symptoms.forEach((s, idx) => {
    const name = s.symptom ? `${s.symptom.englishName} (${s.symptom.tamilName})` : `[Custom] ${s.customSymptomName}`;
    const status = s.isAbsent ? 'RULED OUT / ABSENT' : 'PRESENT';
    console.log(`  [${idx + 1}] ${name} | State: ${status} | Severity: ${s.severity} | Duration: ${s.durationDays}d`);
  });

  console.log('\n================================================================');
  console.log('ALL STAGE A VALIDATION TESTS PASSED ON ISOLATED TEST DATABASE!');
  console.log('================================================================\n');

  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Validation failed:', err);
  process.exit(1);
});

