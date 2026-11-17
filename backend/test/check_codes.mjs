import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function getMax() {
  const patients = await prisma.patient.findMany({ select: { patientCode: true } });
  const nums = patients
    .map(p => p.patientCode.startsWith('P-') ? parseInt(p.patientCode.slice(2), 10) : 0)
    .filter(n => !isNaN(n));
  console.log('Existing patient codes:', patients.map(p => p.patientCode));
  console.log('Max numerical code:', Math.max(...nums));
  await prisma.$disconnect();
}
getMax().catch(console.error);

