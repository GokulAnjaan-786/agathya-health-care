import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const routes = [
  '/',
  '/login',
  '/patients',
  '/medical-database',
  '/consultations',
  '/prescriptions',
  '/follow-ups',
  '/reports',
  '/settings',
];

async function checkRoutes() {
  console.log('=== FRONTEND STATIC & DYNAMIC ROUTE AUDIT ===\n');
  for (const r of routes) {
    try {
      const res = await fetch(`http://localhost:3000${r}`);
      console.log(`${res.status === 200 ? '✅' : '❌'} [HTTP ${res.status}] ${r}`);
    } catch (e) {
      console.log(`❌ [ERR] ${r}: ${e.message}`);
    }
  }

  // Check dynamic patient route
  const samplePatient = await prisma.patient.findFirst({ select: { id: true, patientCode: true } });
  if (samplePatient) {
    const dynamicRes = await fetch(`http://localhost:3000/patients/${samplePatient.id}`);
    console.log(`${dynamicRes.status === 200 ? '✅' : '❌'} [HTTP ${dynamicRes.status}] /patients/${samplePatient.id} (${samplePatient.patientCode})`);
  }

  await prisma.$disconnect();
}

checkRoutes();
