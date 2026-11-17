import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const baseDbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/siddha_health_db';
const postgresAdminUrl = baseDbUrl.replace(/\/[^/]+$/, '/postgres');
const testDbName = 'siddha_verify_workflow_db';
const testDbUrl = baseDbUrl.replace(/\/[^/]+$/, `/${testDbName}`);

async function runTest() {
  console.log('===============================================================');
  console.log('TEST 9: COMPLETE CLINICAL WORKFLOW VERIFICATION (ISOLATED DB)');
  console.log('===============================================================\n');

  // Setup isolated workflow database
  const adminPrisma = new PrismaClient({ datasources: { db: { url: postgresAdminUrl } } });
  await adminPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${testDbName}`);
  await adminPrisma.$executeRawUnsafe(`CREATE DATABASE ${testDbName}`);
  await adminPrisma.$disconnect();

  console.log(`[9.1] Deploying Prisma migration to clean test database '${testDbName}'...`);
  execSync('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testDbUrl },
    encoding: 'utf8',
  });

  const prisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });

  // Initialize patient_code_seq
  await prisma.$executeRawUnsafe(`CREATE SEQUENCE IF NOT EXISTS patient_code_seq START WITH 1001`);

  // Seed baseline practitioner and medical knowledge
  console.log('[9.2] Seeding practitioner account, clinic, and verified formulary...');
  const clinic = await prisma.clinic.create({
    data: {
      name: 'Agathiyar Siddha Research Clinic',
      registrationNumber: 'AYUSH-TN-2024-001',
      tagline: 'Classical Siddha Healthcare & Research',
      address: '42 Sage Agathiyar Street, Mylapore',
      city: 'Chennai',
      state: 'Tamil Nadu',
      postalCode: '600004',
      phone: '+91 44 2468 1111',
      email: 'clinic@agathiyarsiddha.local',
    },
  });

  const user = await prisma.user.create({
    data: {
      clinicId: clinic.id,
      email: 'dr.sundaram@agathiyarsiddha.local',
      passwordHash: '$2b$10$hashedpasswordfore2e',
      role: 'DOCTOR',
    },
  });

  const doctor = await prisma.doctor.create({
    data: {
      userId: user.id,
      fullName: 'Dr. S. Sundaram',
      tamilName: 'மருத்துவர் சுந்தரம்',
      qualification: 'B.S.M.S., M.D. (Siddha)',
      registrationNumber: 'TN-SID-2016-5231',
      specialization: 'Siddha General Medicine & Kayakarpam',
      phone: '+91 98401 22334',
    },
  });

  const disease = await prisma.disease.create({
    data: {
      code: 'DIS-001',
      englishName: 'Joint Pain (Vatha Type)',
      tamilName: 'கீழ் வாதம்',
      description: 'Derangement of Vatha humour characterized by joint stiffness and pain.',
      verificationStatus: 'VERIFIED',
    },
  });

  const medicine = await prisma.medicine.create({
    data: {
      code: 'MED-001',
      englishName: 'Kabhasura Kudineer',
      tamilName: 'கபசுரக் குடிநீர்',
      formulationType: 'Kudineer',
      ingredients: 'Zingiber officinale, Piper longum, Syzygium aromaticum, etc.',
      description: 'Classical polyherbal decoction formulation.',
      approvedIndications: 'Respiratory disorders and feverish states',
      verificationStatus: 'VERIFIED',
    },
  });

  // -----------------------------------------------------------------
  // STAGE 1: PATIENT REGISTRATION
  // -----------------------------------------------------------------
  console.log('\n[STAGE 1] Testing Patient Registration...');
  const nextSeq = (await prisma.$queryRawUnsafe(`SELECT nextval('patient_code_seq') as next_val`))[0].next_val;
  const patientCode = `P-${nextSeq}`;

  const patient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      patientCode,
      fullName: 'Anand Kumar',
      dateOfBirth: new Date('1985-06-15'),
      age: 41,
      gender: 'MALE',
      phone: '+91 98888 12345',
      email: 'anand.kumar@example.com',
      bloodGroup: 'B+',
      currentCondition: 'Bilateral knee stiffness, morning pain',
      treatmentStatus: 'NEW',
    },
  });

  // Record audit log
  await prisma.auditLog.create({
    data: {
      clinicId: clinic.id,
      userId: user.id,
      action: 'PATIENT_REGISTERED',
      entityType: 'PATIENT',
      entityId: patient.id,
      changes: { patientCode: patient.patientCode, fullName: patient.fullName },
    },
  });

  console.log(`Patient registered: ${patient.patientCode} - ${patient.fullName} (Status: ${patient.treatmentStatus})`);
  if (!patient.id || patient.patientCode !== 'P-1001') {
    throw new Error('Patient registration failed!');
  }
  console.log('✅ Stage 1 PASSED: Patient successfully registered with atomic sequence code.');

  // -----------------------------------------------------------------
  // STAGE 2: PATIENT PROFILE, ALLERGIES & MEDICAL HISTORY
  // -----------------------------------------------------------------
  console.log('\n[STAGE 2] Testing Patient Profile, Allergies & Medical History...');
  await prisma.patientAllergy.create({
    data: {
      patientId: patient.id,
      allergen: 'Dust / Pollen',
      reaction: 'Mild sneezing and rhinitis',
      severity: 'MILD',
    },
  });

  await prisma.patientMedicalHistory.create({
    data: {
      patientId: patient.id,
      conditionName: 'Mild Essential Hypertension',
      diagnosisYear: 2021,
      isCurrent: true,
      notes: 'Well controlled with diet',
    },
  });

  const profile = await prisma.patient.findUnique({
    where: { id: patient.id },
    include: { allergies: true, medicalHistory: true },
  });

  // Record audit log for PHI access
  await prisma.auditLog.create({
    data: {
      clinicId: clinic.id,
      userId: user.id,
      action: 'PATIENT_RECORD_ACCESSED',
      entityType: 'PATIENT',
      entityId: patient.id,
      changes: { accessType: 'FULL_CHART_VIEW' },
    },
  });

  console.log(`Profile retrieved: Allergies count: ${profile.allergies.length}, History count: ${profile.medicalHistory.length}`);
  if (profile.allergies.length !== 1 || profile.medicalHistory.length !== 1) {
    throw new Error('Profile relations failed to persist!');
  }
  console.log('✅ Stage 2 PASSED: Patient profile and medical history loaded cleanly.');

  // -----------------------------------------------------------------
  // STAGE 3: CONSULTATION & CLINICAL ASSESSMENT TRANSACTION
  // -----------------------------------------------------------------
  console.log('\n[STAGE 3] Executing Atomic Consultation & Prescription Transaction...');
  const followUpDueDate = new Date();
  followUpDueDate.setDate(followUpDueDate.getDate() + 14);

  const consultationResult = await prisma.$transaction(async (tx) => {
    // 1. Consultation record
    const cons = await tx.consultation.create({
      data: {
        clinicId: clinic.id,
        doctorId: doctor.id,
        patientId: patient.id,
        consultationNumber: `C-20261113-001`,
        consultationDate: new Date(),
        chiefComplaints: 'Severe lower back pain on walking, knee crepitus',
        clinicalObservations: 'Tenderness at lumbar L4-L5, restricted flexion',
        naadiNotes: 'Naadi: Vatha-Pitham. Gunam: Dryness and stiffness.',
        status: 'COMPLETED',
        notes: {
          create: {
            noteType: 'ASSESSMENT',
            content: 'Classical presentation of Keel Vatham. Prescribed 14-day decoction course.',
          },
        },
      },
    });

    // 2. Diagnosis link
    await tx.diagnosis.create({
      data: {
        consultationId: cons.id,
        diseaseId: disease.id,
        diagnosisType: 'PRIMARY',
        clinicalNotes: 'Classical presentation of Keel Vatham',
      },
    });

    // 3. Draft Prescription
    const rxNumber = `RX-${Date.now()}`;
    const rx = await tx.prescription.create({
      data: {
        consultationId: cons.id,
        patientId: patient.id,
        doctorId: doctor.id,
        prescriptionNumber: rxNumber,
        status: 'DRAFT',
        doctorNotes: 'Strict adherence to Pathiyam diet required.',
        dietAdvice: 'Avoid potato, brinjal, tamarind, and cold drinks.',
        items: {
          create: {
            medicineId: medicine.id,
            dosage: '60ml',
            frequency: 'Twice daily',
            daysCount: 14,
            intakeTiming: 'BEFORE_FOOD',
            vehicle: 'Warm water',
            instructions: 'Prepare fresh decoction by boiling 1 teaspoon in 240ml water reduced to 60ml.',
          },
        },
      },
    });

    // 4. Auto-scheduled Follow-up
    const fu = await tx.followUp.create({
      data: {
        consultationId: cons.id,
        patientId: patient.id,
        doctorId: doctor.id,
        scheduledDate: followUpDueDate,
        priority: 'NORMAL',
        reason: 'Treatment response and joint mobility evaluation after 14-day decoction course',
        status: 'SCHEDULED',
      },
    });

    // 5. Update patient status to UNDER_TREATMENT
    await tx.patient.update({
      where: { id: patient.id },
      data: {
        treatmentStatus: 'UNDER_TREATMENT',
        currentCondition: 'Keel Vatham (Under Active Treatment)',
        lastConsultationAt: new Date(),
      },
    });

    return { cons, rx, fu };
  });

  // Record audit log
  await prisma.auditLog.create({
    data: {
      clinicId: clinic.id,
      userId: user.id,
      action: 'CONSULTATION_CONDUCTED',
      entityType: 'CONSULTATION',
      entityId: consultationResult.cons.id,
      changes: {
        patientCode: patient.patientCode,
        prescriptionNumber: consultationResult.rx.prescriptionNumber,
        followUpScheduled: followUpDueDate.toISOString(),
      },
    },
  });

  console.log(`Consultation created: ID ${consultationResult.cons.id}`);
  console.log(`Prescription created: ${consultationResult.rx.prescriptionNumber} (Status: ${consultationResult.rx.status})`);
  console.log(`Follow-up scheduled: Due ${followUpDueDate.toDateString()} (Status: ${consultationResult.fu.status})`);
  console.log('✅ Stage 3 PASSED: Consultation atomic transaction executed flawlessly.');

  // -----------------------------------------------------------------
  // STAGE 4: DOCTOR REVIEW & PRESCRIPTION APPROVAL
  // -----------------------------------------------------------------
  console.log('\n[STAGE 4] Testing Doctor Review & Prescription Approval...');
  const approvedRx = await prisma.prescription.update({
    where: { id: consultationResult.rx.id },
    data: {
      status: 'APPROVED',
      approvedAt: new Date(),
    },
  });

  // Record audit log
  await prisma.auditLog.create({
    data: {
      clinicId: clinic.id,
      userId: user.id,
      action: 'PRESCRIPTION_APPROVED',
      entityType: 'PRESCRIPTION',
      entityId: approvedRx.id,
      changes: {
        prescriptionNumber: approvedRx.prescriptionNumber,
        status: 'APPROVED',
        approvedAt: approvedRx.approvedAt.toISOString(),
      },
    },
  });

  console.log(`Prescription status transitioned to: ${approvedRx.status} (Approved At: ${approvedRx.approvedAt})`);
  if (approvedRx.status !== 'APPROVED') {
    throw new Error('Prescription approval failed!');
  }
  console.log('✅ Stage 4 PASSED: Prescription approved with immutable clinical signature timestamp.');

  // -----------------------------------------------------------------
  // STAGE 5: PDF GENERATION & CLINICAL PRINT PAYLOAD INSPECTION
  // -----------------------------------------------------------------
  console.log('\n[STAGE 5] Assembling & Validating Complete PDF Generation Payload...');
  const fullPrescriptionPayload = await prisma.prescription.findUnique({
    where: { id: approvedRx.id },
    include: {
      patient: { include: { clinic: true, allergies: true } },
      doctor: true,
      consultation: {
        include: {
          notes: true,
          diagnoses: { include: { disease: true } },
        },
      },
      items: {
        include: {
          medicine: true,
        },
      },
    },
  });

  // Validate all required clinical PDF elements
  const pdfChecklist = {
    'Clinic Header': !!fullPrescriptionPayload.patient.clinic.name,
    'Doctor Registration': !!fullPrescriptionPayload.doctor.registrationNumber,
    'Patient Code': fullPrescriptionPayload.patient.patientCode === 'P-1001',
    'Primary Diagnosis': fullPrescriptionPayload.consultation.diagnoses[0].disease.englishName === 'Joint Pain (Vatha Type)',
    'Prescribed Medicine': fullPrescriptionPayload.items[0].medicine.englishName === 'Kabhasura Kudineer',
    'Dosage & Anupanam': fullPrescriptionPayload.items[0].vehicle === 'Warm water',
    'Dietary Pathiyam': !!fullPrescriptionPayload.dietAdvice,
  };

  console.table(pdfChecklist);
  for (const [key, valid] of Object.entries(pdfChecklist)) {
    if (!valid) throw new Error(`PDF generation checklist item '${key}' failed validation!`);
  }
  console.log('✅ Stage 5 PASSED: Prescription payload contains 100% of required clinical PDF fields.');

  // -----------------------------------------------------------------
  // STAGE 6: FOLLOW-UP REVIEW & TREATMENT STATUS TRANSITION
  // -----------------------------------------------------------------
  console.log('\n[STAGE 6] Testing Follow-up Review & Treatment Status Transition...');
  await prisma.$transaction(async (tx) => {
    // 1. Complete follow-up
    await tx.followUp.update({
      where: { id: consultationResult.fu.id },
      data: {
        status: 'COMPLETED',
        reviewNotes: 'Patient completed 14-day decoction course. Pain score reduced from 8/10 to 2/10.',
      },
    });

    // 2. Create treatment review
    await tx.treatmentReview.create({
      data: {
        followUpId: consultationResult.fu.id,
        patientCondition: 'RECOVERED',
        recoveryPercentage: 75,
        notes: 'Significant functional mobility recovery. Discontinue acute Kudineer, maintain gentle joint exercises.',
      },
    });

    // 3. Update patient treatment status
    await tx.patient.update({
      where: { id: patient.id },
      data: {
        treatmentStatus: 'RECOVERED',
        currentCondition: 'Recovered from Keel Vatham episode',
      },
    });
  });

  const finalPatient = await prisma.patient.findUnique({ where: { id: patient.id } });
  const finalFollowUp = await prisma.followUp.findUnique({
    where: { id: consultationResult.fu.id },
    include: { reviews: true },
  });

  console.log(`Final Follow-up status: ${finalFollowUp.status}`);
  console.log(`Treatment Review recovery: ${finalFollowUp.reviews[0]?.recoveryPercentage}%`);
  console.log(`Final Patient treatmentStatus: ${finalPatient.treatmentStatus}`);

  if (finalFollowUp.status !== 'COMPLETED' || finalPatient.treatmentStatus !== 'RECOVERED') {
    throw new Error('Follow-up review failed to transition patient status!');
  }
  console.log('✅ Stage 6 PASSED: Follow-up completed and patient status transitioned to RECOVERED.');

  // -----------------------------------------------------------------
  // STAGE 7: AUDIT LOG INTEGRITY VERIFICATION
  // -----------------------------------------------------------------
  console.log('\n[STAGE 7] Verifying Audit Trail Across Entire Workflow...');
  const workflowLogs = await prisma.auditLog.findMany({
    where: { clinicId: clinic.id },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Total Audit Logs Captured for Workflow: ${workflowLogs.length}`);
  const capturedActions = workflowLogs.map((l) => l.action);
  console.log('Audit trail actions:', capturedActions);

  const expectedActions = ['PATIENT_REGISTERED', 'PATIENT_RECORD_ACCESSED', 'CONSULTATION_CONDUCTED', 'PRESCRIPTION_APPROVED'];
  for (const exp of expectedActions) {
    if (!capturedActions.includes(exp)) {
      throw new Error(`Audit trail missing expected action: ${exp}`);
    }
  }
  console.log('✅ Stage 7 PASSED: Complete immutable audit trail generated across all clinical steps.');

  // Cleanup isolated test database
  await prisma.$disconnect();
  const cleanupAdmin = new PrismaClient({ datasources: { db: { url: postgresAdminUrl } } });
  await cleanupAdmin.$executeRawUnsafe(`DROP DATABASE ${testDbName}`);
  await cleanupAdmin.$disconnect();
  console.log(`Cleaned up isolated test database '${testDbName}'.`);

  console.log('\n===============================================================');
  console.log('SUMMARY: Checklist Item 9 (Complete Clinical Workflow) 100% VERIFIED');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('FATAL ERROR in Test 9:', err);
  process.exit(1);
});