import { PrismaClient } from './backend/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://postgres:postgres@localhost:5432/siddha_health_db?schema=public'
    }
  }
});

async function main() {
  console.log('Connecting to PostgreSQL on localhost:5432...');
  await prisma.$connect();
  console.log('Dropping existing test DB if any...');
  await prisma.$executeRawUnsafe('DROP DATABASE IF EXISTS siddha_health_test_stage_a;');
  console.log('Creating fresh isolated test database: siddha_health_test_stage_a...');
  await prisma.$executeRawUnsafe('CREATE DATABASE siddha_health_test_stage_a;');
  console.log('✓ Successfully created isolated test database: siddha_health_test_stage_a');
  await prisma.$disconnect();
}

main().catch(err => {
  console.error('Failed to create test database:', err);
  process.exit(1);
});

