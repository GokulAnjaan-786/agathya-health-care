import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedMappings() {
  console.log('🌱 Seeding verified disease-symptom and disease-medicine relationships...');

  // Diseases
  const dis001 = await prisma.disease.findUnique({ where: { code: 'DIS-001' } }); // Joint Pain
  const dis002 = await prisma.disease.findUnique({ where: { code: 'DIS-002' } }); // Sinusitis
  const dis003 = await prisma.disease.findUnique({ where: { code: 'DIS-003' } }); // Gastritis
  const dis004 = await prisma.disease.findUnique({ where: { code: 'DIS-004' } }); // Diabetes
  const dis005 = await prisma.disease.findUnique({ where: { code: 'DIS-005' } }); // Asthma

  // Symptoms
  const sym001 = await prisma.symptom.findUnique({ where: { code: 'SYM-001' } }); // Joint Pain & Stiffness
  const sym002 = await prisma.symptom.findUnique({ where: { code: 'SYM-002' } }); // Nasal Blockage
  const sym003 = await prisma.symptom.findUnique({ where: { code: 'SYM-003' } }); // Heartburn
  const sym004 = await prisma.symptom.findUnique({ where: { code: 'SYM-004' } }); // Excessive Thirst
  const sym005 = await prisma.symptom.findUnique({ where: { code: 'SYM-005' } }); // Persistent Cough
  const sym006 = await prisma.symptom.findUnique({ where: { code: 'SYM-006' } }); // Frontal Headache

  // Medicines
  const med001 = await prisma.medicine.findUnique({ where: { code: 'MED-001' } }); // Amukkara Chooranam
  const med002 = await prisma.medicine.findUnique({ where: { code: 'MED-002' } }); // Thirikadugu Chooranam
  const med003 = await prisma.medicine.findUnique({ where: { code: 'MED-003' } }); // Seeraga Chooranam
  const med004 = await prisma.medicine.findUnique({ where: { code: 'MED-004' } }); // Pinda Thailam
  const med005 = await prisma.medicine.findUnique({ where: { code: 'MED-005' } }); // Nilavembu Kudineer

  // 1. Disease - Symptom Mappings
  const dsPairs = [
    { diseaseId: dis001?.id, symptomId: sym001?.id, isCardinal: true, severityWeight: 3 },
    { diseaseId: dis002?.id, symptomId: sym002?.id, isCardinal: true, severityWeight: 3 },
    { diseaseId: dis002?.id, symptomId: sym006?.id, isCardinal: false, severityWeight: 2 },
    { diseaseId: dis003?.id, symptomId: sym003?.id, isCardinal: true, severityWeight: 3 },
    { diseaseId: dis004?.id, symptomId: sym004?.id, isCardinal: true, severityWeight: 3 },
    { diseaseId: dis005?.id, symptomId: sym005?.id, isCardinal: true, severityWeight: 3 },
  ];

  for (const ds of dsPairs) {
    if (ds.diseaseId && ds.symptomId) {
      await prisma.diseaseSymptom.upsert({
        where: { diseaseId_symptomId: { diseaseId: ds.diseaseId, symptomId: ds.symptomId } },
        update: {},
        create: {
          diseaseId: ds.diseaseId,
          symptomId: ds.symptomId,
          isCardinal: ds.isCardinal,
          severityWeight: ds.severityWeight,
        },
      });
    }
  }

  // 2. Disease - Medicine Mappings
  const dmPairs = [
    { diseaseId: dis001?.id, medicineId: med001?.id, indicationNotes: 'Internal restorative formulation' },
    { diseaseId: dis001?.id, medicineId: med004?.id, indicationNotes: 'External medicated oil application' },
    { diseaseId: dis002?.id, medicineId: med002?.id, indicationNotes: 'Digestive and Kapha expectorant' },
    { diseaseId: dis002?.id, medicineId: med005?.id, indicationNotes: 'Anti-inflammatory decoction' },
    { diseaseId: dis003?.id, medicineId: med003?.id, indicationNotes: 'Pitta calming carminative' },
  ];

  for (const dm of dmPairs) {
    if (dm.diseaseId && dm.medicineId) {
      await prisma.diseaseMedicine.upsert({
        where: { diseaseId_medicineId: { diseaseId: dm.diseaseId, medicineId: dm.medicineId } },
        update: {},
        create: {
          diseaseId: dm.diseaseId,
          medicineId: dm.medicineId,
          indicationNotes: dm.indicationNotes,
        },
      });
    }
  }

  console.log('✅ Disease-Symptom and Disease-Medicine mappings seeded successfully!');
  await prisma.$disconnect();
}

seedMappings().catch(console.error);

