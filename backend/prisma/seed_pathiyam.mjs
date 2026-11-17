import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedPathiyam() {
  console.log('[SEED PATHIYAM] Enhancing medicines with classical Pathiyam and administration details...');

  const pathiyamData = [
    {
      code: 'MED-001', // Amukkara Chooranam
      alternativeNames: ['Ashwagandha Chooranam', 'அமுக்கரா சூரணம்', 'Withania Powder'],
      instructions: {
        prescribedDosage: '1 - 2 grams twice daily',
        morningInstructions: '1 gram with warm cow milk after breakfast',
        afternoonInstructions: 'None',
        nightInstructions: '1 - 2 grams with warm milk or pure honey before bedtime',
        frequency: 'Twice daily',
        treatmentDuration: '30 to 45 days',
        specialInstructions: 'Best consumed at room temperature with lukewarm milk to enhance Vatha pacification.',
      },
      pathiyam: {
        foodsAllowed: [
          'Boiled cow milk',
          'Pure ghee (Nai)',
          'Red rice / Hand-pounded rice',
          'Pomegranate (Mathulai)',
          'Almonds & soaked raisins',
          'Green gram soup (Paasi paruppu)',
        ],
        foodsToAvoid: [
          'Excessively dry or stale foods',
          'Bitter gourd (Pavakkai) in excess',
          'Alcohol and tobacco',
          'Deep-fried oily items',
          'Cold refrigerated beverages',
        ],
        lifestyleInstructions: [
          'Ensure 7-8 hours of uninterrupted night sleep',
          'Avoid intense physical exhaustion during the course',
          'Warm sesame oil bath (Ennai muzhukku) once weekly',
        ],
        specialPrecautions: [
          'Consult physician if history of acute thyrotoxicosis',
          'Not recommended during active acute febrile illnesses',
        ],
        additionalInstructions: 'Classical Rasayana (Kayakarpam) rejuvenation formulation for chronic Vatha pacification.',
      },
    },
    {
      code: 'MED-002', // Thirikadugu Chooranam
      alternativeNames: ['Trikatu Chooranam', 'திரிகடுகு', 'Three Pungents Powder'],
      instructions: {
        prescribedDosage: '500mg - 1g twice daily',
        morningInstructions: '500mg with pure honey after morning meal',
        afternoonInstructions: 'None',
        nightInstructions: '500mg with honey or lukewarm water after dinner',
        frequency: 'Twice daily',
        treatmentDuration: '10 to 15 days',
        specialInstructions: 'Mix thoroughly with honey to form a paste before ingestion.',
      },
      pathiyam: {
        foodsAllowed: [
          'Warm rice gruel (Kanji) with pepper',
          'Ginger rasam',
          'Garlic tempered lentils',
          'Boiled warm water',
          'Puffed rice (Pori)',
        ],
        foodsToAvoid: [
          'Cold water and ice items',
          'Curd (Thayir) and buttermilk in night',
          'Tuberous vegetables (Kizhangu)',
          'Heavy greasy sweets',
        ],
        lifestyleInstructions: [
          'Steam inhalation with thulasi or omam leaves twice daily',
          'Avoid direct exposure to early morning cold mist and AC airflow',
        ],
        specialPrecautions: [
          'Avoid taking on an empty stomach to prevent heartburn',
          'Reduce dose if burning micturition is noticed',
        ],
        additionalInstructions: 'Potent Agni deepana (digestive stimulant) and Kapha haram formulation.',
      },
    },
    {
      code: 'MED-003', // Seeraga Chooranam
      alternativeNames: ['Jeeraga Chooranam', 'சீரக சூரணம்', 'Cumin Carminative Formulation'],
      instructions: {
        prescribedDosage: '1 - 2 grams before food',
        morningInstructions: '1 gram with warm water 20 minutes before breakfast',
        afternoonInstructions: 'None',
        nightInstructions: '1 gram with warm water 20 minutes before dinner',
        frequency: 'Twice daily',
        treatmentDuration: '20 days',
        specialInstructions: 'Can be stirred into warm water and sipped slowly.',
      },
      pathiyam: {
        foodsAllowed: [
          'Tender coconut water (Elaneer)',
          'Thin buttermilk with curry leaves and asafetida',
          'Pomegranate juice',
          'Ash gourd (Vellai poosani) soup',
          'Bottle gourd and ridge gourd',
        ],
        foodsToAvoid: [
          'Excess green chillies and red chilli powder',
          'Vinegar and pungent pickles',
          'Caffeinated tea and coffee in excess',
          'Skipping meals or erratic meal timings',
        ],
        lifestyleInstructions: [
          'Maintain regular meal timings (avoid fasting)',
          'Engage in light walking after meals',
          'Avoid intense anger, agitation, and mental stress (Pitha triggers)',
        ],
        specialPrecautions: [
          'Safe for long-term supportive therapy for gastric hyperacidity',
        ],
        additionalInstructions: 'Alleviates Gunmam (acid peptic pathology) by neutralizing aggravated Azhal (Pitham).',
      },
    },
    {
      code: 'MED-004', // Pinda Thailam
      alternativeNames: ['பிண்ட தைலம்', 'Manjistha Medicated Joint Oil'],
      instructions: {
        prescribedDosage: 'External application quantum sufficiat',
        morningInstructions: 'Gently apply over affected joints 30 minutes before warm bath',
        afternoonInstructions: 'None',
        nightInstructions: 'Apply gentle film over painful joints before bedtime',
        frequency: '1 to 2 times daily',
        treatmentDuration: '3 to 4 weeks',
        specialInstructions: 'FOR EXTERNAL APPLICATION ONLY. Do not massage vigorously on inflamed or swollen joints.',
      },
      pathiyam: {
        foodsAllowed: [
          'Easily digestible vegetarian diet',
          'Moong dal and bottle gourd',
          'Fresh papaya and sweet fruits',
        ],
        foodsToAvoid: [
          'Red meat and seafood during active inflammatory flare',
          'Fermented overnight batter (Pazhaya saadham) if prone to Vatham',
        ],
        lifestyleInstructions: [
          'Wash off with mild warm water after 30 minutes',
          'Avoid exposure to direct cold draft immediately after application',
        ],
        specialPrecautions: [
          'External application only; do not ingest',
          'Avoid applying on open broken skin or abrasions',
        ],
        additionalInstructions: 'Classical cooling Pitta-Vatha shamana oil for inflammatory arthritis and burning joints.',
      },
    },
    {
      code: 'MED-005', // Nilavembu Kudineer
      alternativeNames: ['Andrographis Decoction', 'நிலவேம்புக் குடிநீர்', 'Fever Cleansing Decoction'],
      instructions: {
        prescribedDosage: '30 - 60ml freshly prepared decoction',
        morningInstructions: '30ml - 60ml warm decoction on empty stomach before breakfast',
        afternoonInstructions: 'None',
        nightInstructions: '30ml - 60ml warm decoction before dinner',
        frequency: 'Twice daily',
        treatmentDuration: '5 to 7 days',
        specialInstructions: 'Boil 5g (1 teaspoon) in 240ml water and reduce to 60ml, filter and consume lukewarm.',
      },
      pathiyam: {
        foodsAllowed: [
          'Warm boiled barley water',
          'Rice porridge with pepper and cumin',
          'Steamed idlis with coriander chutney',
          'Boiled and cooled drinking water',
        ],
        foodsToAvoid: [
          'Heavy oily, tamarind-rich curries',
          'Cold refrigerated foods and dairy products',
          'Raw salads and heavy non-vegetarian food',
        ],
        lifestyleInstructions: [
          'Complete physical bed rest during febrile course',
          'Wear light cotton clothes, avoid heavy blankets that trap sweat',
        ],
        specialPrecautions: [
          'High bitterness; children can take with small teaspoon of honey',
          'Not recommended in pregnancy without strict specialist supervision',
        ],
        additionalInstructions: 'Flagship antiviral and antipyretic formulation for Kaba-Vatha Suram (viral fevers).',
      },
    },
  ];

  for (const item of pathiyamData) {
    const med = await prisma.medicine.findUnique({ where: { code: item.code } });
    if (!med) {
      console.log(`Medicine with code ${item.code} not found, skipping.`);
      continue;
    }

    // Update alternativeNames
    await prisma.medicine.update({
      where: { id: med.id },
      data: {
        alternativeNames: item.alternativeNames,
      },
    });

    // Upsert Pathiyam
    await prisma.medicinePathiyam.upsert({
      where: { medicineId: med.id },
      update: {
        foodsAllowed: item.pathiyam.foodsAllowed,
        foodsToAvoid: item.pathiyam.foodsToAvoid,
        lifestyleInstructions: item.pathiyam.lifestyleInstructions,
        specialPrecautions: item.pathiyam.specialPrecautions,
        additionalInstructions: item.pathiyam.additionalInstructions,
      },
      create: {
        medicineId: med.id,
        foodsAllowed: item.pathiyam.foodsAllowed,
        foodsToAvoid: item.pathiyam.foodsToAvoid,
        lifestyleInstructions: item.pathiyam.lifestyleInstructions,
        specialPrecautions: item.pathiyam.specialPrecautions,
        additionalInstructions: item.pathiyam.additionalInstructions,
      },
    });

    // Update or create instruction details
    const existingInst = await prisma.medicineInstruction.findFirst({
      where: { medicineId: med.id },
    });

    if (existingInst) {
      await prisma.medicineInstruction.update({
        where: { id: existingInst.id },
        data: {
          prescribedDosage: item.instructions.prescribedDosage,
          morningInstructions: item.instructions.morningInstructions,
          afternoonInstructions: item.instructions.afternoonInstructions,
          nightInstructions: item.instructions.nightInstructions,
          frequency: item.instructions.frequency,
          treatmentDuration: item.instructions.treatmentDuration,
          specialInstructions: item.instructions.specialInstructions,
        },
      });
    }

    console.log(`✅ Seeded Pathiyam & administration details for: ${med.englishName} (${med.code})`);
  }

  await prisma.$disconnect();
  console.log('[SEED PATHIYAM] Completed successfully.');
}

seedPathiyam().catch((err) => {
  console.error('Error seeding Pathiyam:', err);
  process.exit(1);
});

