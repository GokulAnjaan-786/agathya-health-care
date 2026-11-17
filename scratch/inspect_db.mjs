import { PrismaClient } from '../backend/node_modules/@prisma/client/index.js';
const prisma = new PrismaClient();

async function main() {
  const diseases = await prisma.disease.findMany({
    include: {
      diseaseSymptoms: { include: { symptom: true } },
      diseaseMedicines: { include: { medicine: true } }
    }
  });
  console.log('=== DISEASES & MAPPINGS ===');
  for (const d of diseases) {
    console.log(`Disease: [${d.code}] ${d.englishName} (${d.tamilName}) - Status: ${d.verificationStatus}`);
    console.log('  Symptoms:', d.diseaseSymptoms.map(ds => `${ds.symptom.code}: ${ds.symptom.englishName} (cardinal: ${ds.isCardinal})`).join(', ') || 'NONE');
    console.log('  Medicines:', d.diseaseMedicines.map(dm => `${dm.medicine.code}: ${dm.medicine.englishName} (status: ${dm.medicine.verificationStatus})`).join(', ') || 'NONE');
  }
  
  const symptoms = await prisma.symptom.findMany();
  console.log('\n=== ALL SYMPTOMS ===');
  for (const s of symptoms) {
    console.log(`Symptom: [${s.code}] ${s.englishName} (${s.tamilName}) [ID: ${s.id}]`);
  }

  const medicines = await prisma.medicine.findMany({ select: { id: true, code: true, englishName: true, verificationStatus: true } });
  console.log('\n=== MEDICINES COUNT ===', medicines.length);

  const consultations = await prisma.consultation.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { symptoms: true, diagnoses: true }
  });
  console.log('\n=== RECENT CONSULTATIONS ===');
  for (const c of consultations) {
    console.log(`Consultation ${c.consultationNumber} (Patient: ${c.patientId}): symptoms count = ${c.symptoms.length}, diagnoses count = ${c.diagnoses.length}, provDisease = ${c.provisionalDisease}, snapshot = ${c.clinicalIntelligenceSnapshot ? 'EXISTS' : 'NULL'}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
