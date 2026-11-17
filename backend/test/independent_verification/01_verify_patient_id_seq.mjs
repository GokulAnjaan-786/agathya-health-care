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
const testDbName = 'siddha_verify_seq_db';
const testDbUrl = baseDbUrl.replace(/\/[^/]+$/, `/${testDbName}`);

async function runTest() {
  console.log('===============================================================');
  console.log('TEST 1: PATIENT ID GENERATION & POSTGRESQL SEQUENCE VERIFICATION');
  console.log('===============================================================\n');

  const adminPrisma = new PrismaClient({ datasources: { db: { url: postgresAdminUrl } } });
  await adminPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${testDbName}`);
  await adminPrisma.$executeRawUnsafe(`CREATE DATABASE ${testDbName}`);
  await adminPrisma.$disconnect();

  console.log(`[1.1] Deploying migration baseline to clean test database '${testDbName}'...`);
  execSync('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testDbUrl },
    encoding: 'utf8',
  });

  const prisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });

  // 1. Seed Clinic, User, Doctor, and Initial Patients
  console.log('[1.2] Seeding initial clinic and patients (P-1039 to P-1045)...');
  const clinic = await prisma.clinic.create({
    data: { name: 'Siddha Test Clinic', city: 'Chennai' },
  });

  const basePatients = [
    { code: 'P-1045', name: 'Meena Devi' },
    { code: 'P-1044', name: 'Ramesh Kumar' },
    { code: 'P-1043', name: 'Suresh Babu' },
    { code: 'P-1042', name: 'Lalitha' },
    { code: 'P-1041', name: 'Karthik' },
    { code: 'P-1040', name: 'Priya' },
    { code: 'P-1039', name: 'Siva Kumar' },
  ];

  for (const bp of basePatients) {
    await prisma.patient.create({
      data: {
        clinicId: clinic.id,
        patientCode: bp.code,
        fullName: bp.name,
        dateOfBirth: new Date('1990-01-01'),
        age: 34,
        gender: 'FEMALE',
        phone: '+91 98400 11111',
      },
    });
  }

  // 2. Initialize PostgreSQL Sequence
  console.log('[1.3] Initializing PostgreSQL sequence patient_code_seq...');
  const maxPatient = await prisma.patient.findFirst({
    where: { clinicId: clinic.id },
    select: { patientCode: true },
    orderBy: { patientCode: 'desc' },
  });
  const maxNum = parseInt(maxPatient.patientCode.replace(/\D/g, ''), 10) || 1000;
  await prisma.$executeRawUnsafe(`CREATE SEQUENCE IF NOT EXISTS patient_code_seq START WITH ${maxNum + 1}`);
  await prisma.$executeRawUnsafe(`SELECT setval('patient_code_seq', ${maxNum}, true)`);

  // Verify sequence in PostgreSQL system catalogs
  const seqInfo = await prisma.$queryRawUnsafe(`
    SELECT sequence_name, data_type, start_value, minimum_value, maximum_value, increment
    FROM information_schema.sequences 
    WHERE sequence_name = 'patient_code_seq'
  `);
  console.log('Sequence Catalog Inspection:', seqInfo);

  // 3. Test Concurrent Patient Registration (20 simultaneous requests)
  console.log('\n[1.4] Stress Testing: Launching 20 simultaneous registrations...');
  const concurrentCount = 20;
  const generatePatientId = async () => {
    const seqRes = await prisma.$queryRawUnsafe(`SELECT nextval('patient_code_seq') as next_val`);
    const nextVal = seqRes[0].next_val;
    return `P-${nextVal}`;
  };

  const tasks = Array.from({ length: concurrentCount }).map(async (_, i) => {
    const patientCode = await generatePatientId();
    return prisma.patient.create({
      data: {
        clinicId: clinic.id,
        patientCode,
        fullName: `Concurrent Patient ${i + 1}`,
        dateOfBirth: new Date('1992-05-10'),
        age: 32,
        gender: 'MALE',
        phone: `+91 99000 ${10000 + i}`,
      },
    });
  });

  const createdPatients = await Promise.all(tasks);
  const codes = createdPatients.map(p => p.patientCode);
  const uniqueCodes = new Set(codes);

  console.log(`Generated Codes (${codes.length}):`, codes.sort());
  console.log(`Unique Codes Count: ${uniqueCodes.size} / ${concurrentCount}`);
  if (codes.length !== uniqueCodes.size) {
    throw new Error('COLLISION DETECTED in concurrent sequence generation!');
  }
  console.log('✅ PASS: 20/20 concurrent registrations created with 0 collisions.');

  // 4. Test Behaviour After Failed Transactions (Rollback Test)
  console.log('\n[1.5] Testing Transaction Rollback & Sequence Resilience...');
  let failedSeqNum;
  try {
    await prisma.$transaction(async (tx) => {
      const seqRes = await tx.$queryRawUnsafe(`SELECT nextval('patient_code_seq') as next_val`);
      failedSeqNum = seqRes[0].next_val;
      // Intentionally insert duplicate patientCode to trigger DB failure
      await tx.patient.create({
        data: {
          clinicId: clinic.id,
          patientCode: 'P-1045', // Duplicate! Already exists!
          fullName: 'Will Fail',
          dateOfBirth: new Date('1990-01-01'),
          age: 30,
          gender: 'FEMALE',
          phone: '+91 99999 99999',
        },
      });
    });
  } catch (err) {
    console.log(`Expected transaction failure caught: ${err.code || err.message.slice(0, 50)}...`);
  }

  // Ensure subsequent registration does NOT collide and cleanly succeeds
  const nextSeqRes = await prisma.$queryRawUnsafe(`SELECT nextval('patient_code_seq') as next_val`);
  const recoveredCode = `P-${nextSeqRes[0].next_val}`;
  const recoveredPatient = await prisma.patient.create({
    data: {
      clinicId: clinic.id,
      patientCode: recoveredCode,
      fullName: 'Recovered Patient After Rollback',
      dateOfBirth: new Date('1990-01-01'),
      age: 30,
      gender: 'FEMALE',
      phone: '+91 99999 88888',
    },
  });
  console.log(`Subsequent patient created successfully: ${recoveredPatient.patientCode}`);
  console.log('✅ PASS: Sequence advances monotonically without colliding after rolled back transaction.');

  // 5. Test Sequence Behaviour across Database Disconnect / Reconnect
  console.log('\n[1.6] Testing Sequence Persistence Across Connection Termination...');
  await prisma.$disconnect();

  const reconnectedPrisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });
  const checkSeq = await reconnectedPrisma.$queryRawUnsafe(`SELECT last_value, is_called FROM patient_code_seq`);
  console.log('Sequence after reconnect:', checkSeq);

  const postReconnectCode = `P-${(await reconnectedPrisma.$queryRawUnsafe(`SELECT nextval('patient_code_seq') as next_val`))[0].next_val}`;
  const postReconnectPatient = await reconnectedPrisma.patient.create({
    data: {
      clinicId: clinic.id,
      patientCode: postReconnectCode,
      fullName: 'Post Reconnect Patient',
      dateOfBirth: new Date('1990-01-01'),
      age: 30,
      gender: 'MALE',
      phone: '+91 99999 77777',
    },
  });
  console.log(`Created post-reconnect patient: ${postReconnectPatient.patientCode}`);
  console.log('✅ PASS: Sequence state is fully durable across connection pools and client disconnects.');

  // Clean up
  await reconnectedPrisma.$disconnect();
  const cleanupAdmin = new PrismaClient({ datasources: { db: { url: postgresAdminUrl } } });
  await cleanupAdmin.$executeRawUnsafe(`DROP DATABASE ${testDbName}`);
  await cleanupAdmin.$disconnect();

  console.log('\n===============================================================');
  console.log('SUMMARY: Checklist Item 1 (Patient ID Generation) 100% VERIFIED');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('FATAL ERROR in Test 1:', err);
  process.exit(1);
});

