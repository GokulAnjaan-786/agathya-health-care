import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function auditDatabase() {
  console.log('=== POSTGRESQL 17 & PRISMA DATABASE AUDIT ===\n');

  // 1. Table Count & Names
  const tables = await prisma.$queryRawUnsafe(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `);

  console.log(`1. Total Registered Relations: ${tables.length} tables`);
  tables.forEach((t, i) => console.log(`   ${(i + 1).toString().padStart(2, ' ')}. ${t.table_name}`));

  // 2. Inspect Primary Keys
  console.log('\n2. Primary Key Audit (UUID validation):');
  const pkInfo = await prisma.$queryRawUnsafe(`
    SELECT
      tc.table_name,
      kcu.column_name,
      c.data_type,
      c.udt_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.columns c
      ON kcu.table_name = c.table_name
      AND kcu.column_name = c.column_name
      AND kcu.table_schema = c.table_schema
    WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name;
  `);

  pkInfo.forEach(pk => {
    const isTextOrUuid = pk.data_type === 'text' || pk.udt_name === 'uuid';
    console.log(`   - ${pk.table_name}.${pk.column_name}: ${pk.data_type} (${pk.udt_name}) [${isTextOrUuid ? 'OK' : 'FLAG'}]`);
  });

  // 3. Inspect Foreign Keys
  console.log('\n3. Foreign Key Constraints Audit:');
  const fks = await prisma.$queryRawUnsafe(`
    SELECT
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name,
      rc.delete_rule
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    JOIN information_schema.referential_constraints AS rc
      ON rc.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name;
  `);

  console.log(`   Found ${fks.length} Foreign Key Constraints:`);
  fks.forEach(fk => {
    console.log(`   - ${fk.table_name}.${fk.column_name} -> ${fk.foreign_table_name}.${fk.foreign_column_name} (ON DELETE ${fk.delete_rule})`);
  });

  // 4. Inspect Indexes
  console.log('\n4. Database Indexes:');
  const indexes = await prisma.$queryRawUnsafe(`
    SELECT
      tablename,
      indexname,
      indexdef
    FROM pg_indexes
    WHERE schemaname = 'public'
    ORDER BY tablename, indexname;
  `);
  console.log(`   Found ${indexes.length} Indexes across tables.`);

  // 5. Inspect Record Counts & Seed Data Classification
  console.log('\n5. Current Record Counts & Data Classification:');
  const counts = {
    clinics: await prisma.clinic.count(),
    users: await prisma.user.count(),
    doctors: await prisma.doctor.count(),
    patients: await prisma.patient.count(),
    allergies: await prisma.patientAllergy.count(),
    medicalHistory: await prisma.patientMedicalHistory.count(),
    diseases: await prisma.disease.count(),
    symptoms: await prisma.symptom.count(),
    synonyms: await prisma.symptomSynonym.count(),
    diseaseSymptoms: await prisma.diseaseSymptom.count(),
    medicines: await prisma.medicine.count(),
    diseaseMedicines: await prisma.diseaseMedicine.count(),
    instructions: await prisma.medicineInstruction.count(),
    precautions: await prisma.medicinePrecaution.count(),
    consultations: await prisma.consultation.count(),
    consultationNotes: await prisma.consultationNote.count(),
    consultationSymptoms: await prisma.consultationSymptom.count(),
    diagnoses: await prisma.diagnosis.count(),
    prescriptions: await prisma.prescription.count(),
    prescriptionItems: await prisma.prescriptionItem.count(),
    followUps: await prisma.followUp.count(),
    treatmentReviews: await prisma.treatmentReview.count(),
    auditLogs: await prisma.auditLog.count(),
  };

  for (const [entity, count] of Object.entries(counts)) {
    console.log(`   - ${entity.padEnd(22, ' ')}: ${count} records`);
  }

  // 6. Audit Medical Knowledge Data
  console.log('\n6. Medical Data Integrity Inspection:');
  const allDiseases = await prisma.disease.findMany({ select: { code: true, englishName: true, tamilName: true, verificationStatus: true, sourceReference: true } });
  console.log('   Diseases:');
  allDiseases.forEach(d => console.log(`     [${d.verificationStatus}] ${d.code}: ${d.englishName} (${d.tamilName}) | Source: ${d.sourceReference || 'None'}`));

  const allMeds = await prisma.medicine.findMany({ select: { code: true, englishName: true, tamilName: true, formulationType: true, verificationStatus: true, sourceReference: true } });
  console.log('   Medicines:');
  allMeds.forEach(m => console.log(`     [${m.verificationStatus}] ${m.code}: ${m.englishName} (${m.tamilName}) | Type: ${m.formulationType} | Source: ${m.sourceReference || 'None'}`));

  await prisma.$disconnect();
}

auditDatabase().catch(console.error);

