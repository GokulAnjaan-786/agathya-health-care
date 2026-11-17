import { PrismaClient } from './backend/node_modules/@prisma/client/index.js';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'postgresql://postgres:postgres@localhost:5432/siddha_health_db?schema=public'
    }
  }
});

async function main() {
  await prisma.$connect();
  const symptoms = await prisma.$queryRawUnsafe('SELECT "consultationId", "symptomId", count(*) FROM "consultation_symptoms" GROUP BY "consultationId", "symptomId" HAVING count(*) > 1;');
  console.log('Duplicates check:', symptoms);
  if (symptoms.length === 0) {
    console.log('✓ 0 duplicate (consultationId, symptomId) pairs in production database. Safe to migrate!');
  } else {
    throw new Error('Duplicates exist!');
  }
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
