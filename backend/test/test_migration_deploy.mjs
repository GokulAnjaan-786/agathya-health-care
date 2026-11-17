import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const baseDbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/siddha_health_db';
const postgresAdminUrl = baseDbUrl.replace(/\/[^/]+$/, '/postgres');
const testDbName = 'siddha_test_db';
const testDbUrl = baseDbUrl.replace(/\/[^/]+$/, `/${testDbName}`);

async function run() {
  console.log('[MIGRATION TEST] Connecting to PostgreSQL admin database via Prisma...');
  const adminPrisma = new PrismaClient({
    datasources: { db: { url: postgresAdminUrl } },
  });

  try {
    console.log(`[MIGRATION TEST] Creating clean test database '${testDbName}'...`);
    await adminPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${testDbName}`);
    await adminPrisma.$executeRawUnsafe(`CREATE DATABASE ${testDbName}`);
    await adminPrisma.$disconnect();

    console.log('[MIGRATION TEST] Executing prisma migrate deploy against test database...');
    const result = execSync('npx prisma migrate deploy', {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: testDbUrl },
      encoding: 'utf8',
    });
    console.log(result);

    console.log('[MIGRATION TEST] Verifying schema and tables in test database...');
    const testPrisma = new PrismaClient({
      datasources: { db: { url: testDbUrl } },
    });

    const tablesRes = await testPrisma.$queryRawUnsafe(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    const tableNames = (tablesRes || []).map((r) => r.table_name);
    console.log(`[MIGRATION TEST] Successfully deployed ${tableNames.length} tables to ${testDbName}:`);
    console.log(tableNames.join(', '));

    await testPrisma.$disconnect();

    console.log(`[MIGRATION TEST] Cleaning up: dropping test database '${testDbName}'...`);
    const cleanupAdmin = new PrismaClient({
      datasources: { db: { url: postgresAdminUrl } },
    });
    await cleanupAdmin.$executeRawUnsafe(`DROP DATABASE ${testDbName}`);
    await cleanupAdmin.$disconnect();

    console.log('[MIGRATION TEST] SUCCESS! Prisma migration baseline 0_init verified on fresh database.');
  } catch (err) {
    console.error('[MIGRATION TEST] Error running migration test:', err);
    process.exit(1);
  }
}

run();
