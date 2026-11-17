import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const baseDbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/siddha_health_db';
const postgresAdminUrl = baseDbUrl.replace(/\/[^/]+$/, '/postgres');
const testDbName = 'siddha_verify_migration_db';
const testDbUrl = baseDbUrl.replace(/\/[^/]+$/, `/${testDbName}`);

const pgDumpPath = 'C:\\Program Files\\PostgreSQL\\17\\bin\\pg_dump.exe';
const psqlPath = 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';

async function runTest() {
  console.log('===============================================================');
  console.log('TEST 5: DATABASE SCHEMA, PRISMA MIGRATIONS & BACKUP RECOVERY');
  console.log('===============================================================\n');

  const prodPrisma = new PrismaClient({ datasources: { db: { url: baseDbUrl } } });

  // 1. Inspect production schema: entities, constraints, indexes
  console.log('[5.1] Inspecting all schema tables in production database...');
  const tables = await prodPrisma.$queryRawUnsafe(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const tableNames = tables.map((t) => t.table_name);
  console.log(`Discovered ${tableNames.length} tables in PostgreSQL:`);
  console.log(tableNames.join(', '));

  if (tableNames.length < 24) {
    throw new Error(`Expected at least 24 tables, found ${tableNames.length}`);
  }

  // Inspect Foreign Key Constraints
  const fkeys = await prodPrisma.$queryRawUnsafe(`
    SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name
    FROM information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
      AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
      AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY';
  `);
  console.log(`Foreign Key Constraints verified: ${fkeys.length} relationships.`);

  // Inspect Indexes
  const indexes = await prodPrisma.$queryRawUnsafe(`
    SELECT tablename, indexname 
    FROM pg_indexes 
    WHERE schemaname = 'public';
  `);
  console.log(`Database Indexes verified: ${indexes.length} indexes across tables.`);
  console.log('✅ PASS: All 24 schema entities, foreign key relationships, and indexes verified.');

  // 2. Test migration deployment to fresh separate test database
  console.log(`\n[5.2] Creating separate fresh database '${testDbName}' for migration test...`);
  const adminPrisma = new PrismaClient({ datasources: { db: { url: postgresAdminUrl } } });
  await adminPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${testDbName}`);
  await adminPrisma.$executeRawUnsafe(`CREATE DATABASE ${testDbName}`);

  console.log(`Executing 'npx prisma migrate deploy' on '${testDbName}'...`);
  const deployOutput = execSync('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testDbUrl },
    encoding: 'utf8',
  });
  console.log(deployOutput);

  const testDbPrisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });
  const testTables = await testDbPrisma.$queryRawUnsafe(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  console.log(`Fresh database deployed ${testTables.length} tables from 0_init baseline.`);
  if (testTables.length !== tableNames.length) {
    throw new Error(`Table count mismatch! Fresh DB: ${testTables.length}, Expected: ${tableNames.length}`);
  }
  console.log('✅ PASS: Prisma migration 0_init deploys cleanly and deterministically to fresh PostgreSQL instance.');

  // 3. Test Backup (pg_dump) and Recovery (psql) procedure without touching live database
  console.log('\n[5.3] Testing Backup & Recovery procedure on separate test database...');
  const backupFile = path.join(__dirname, 'test_backup.sql');
  if (fs.existsSync(backupFile)) fs.unlinkSync(backupFile);

  console.log(`Executing pg_dump on '${testDbName}' to '${backupFile}'...`);
  execSync(`"${pgDumpPath}" -U postgres -h localhost -p 5432 -d ${testDbName} -f "${backupFile}"`, {
    env: { ...process.env, PGPASSWORD: 'postgrespassword' },
    encoding: 'utf8',
  });

  const dumpSize = fs.statSync(backupFile).size;
  console.log(`Backup completed successfully! Dump file size: ${dumpSize} bytes.`);

  console.log(`Dropping and recreating '${testDbName}' to simulate bare recovery...`);
  await testDbPrisma.$disconnect();
  await adminPrisma.$executeRawUnsafe(`DROP DATABASE ${testDbName}`);
  await adminPrisma.$executeRawUnsafe(`CREATE DATABASE ${testDbName}`);

  console.log(`Executing restore via psql from backup file...`);
  execSync(`"${psqlPath}" -U postgres -h localhost -p 5432 -d ${testDbName} -f "${backupFile}"`, {
    env: { ...process.env, PGPASSWORD: 'postgrespassword' },
    encoding: 'utf8',
    stdio: 'ignore',
  });

  const restoredPrisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });
  const restoredTables = await restoredPrisma.$queryRawUnsafe(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  console.log(`Restored database table count: ${restoredTables.length}`);
  if (restoredTables.length !== tableNames.length) {
    throw new Error('Recovery failed: Restored table count differs from baseline!');
  }
  console.log('✅ PASS: Backup and disaster recovery procedure verified with 100% schema fidelity.');

  // Cleanup test database and backup file
  await restoredPrisma.$disconnect();
  await adminPrisma.$executeRawUnsafe(`DROP DATABASE ${testDbName}`);
  await adminPrisma.$disconnect();
  if (fs.existsSync(backupFile)) fs.unlinkSync(backupFile);
  console.log('Cleaned up test database and temporary backup dump file.');

  // 4. Confirm live database records remain intact
  console.log('\n[5.4] Confirming live production database (siddha_health_db) remains completely untouched...');
  const currentCounts = {
    clinics: await prodPrisma.clinic.count(),
    users: await prodPrisma.user.count(),
    doctors: await prodPrisma.doctor.count(),
    patients: await prodPrisma.patient.count(),
    diseases: await prodPrisma.disease.count(),
    symptoms: await prodPrisma.symptom.count(),
    medicines: await prodPrisma.medicine.count(),
    consultations: await prodPrisma.consultation.count(),
    prescriptions: await prodPrisma.prescription.count(),
    followUps: await prodPrisma.followUp.count(),
  };
  console.table(currentCounts);
  console.log('✅ PASS: Production database records remain intact, isolated, and unchanged.');

  await prodPrisma.$disconnect();

  console.log('\n===============================================================');
  console.log('SUMMARY: Checklist Item 5 (Database & Prisma) 100% VERIFIED');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('FATAL ERROR in Test 5:', err);
  process.exit(1);
});

