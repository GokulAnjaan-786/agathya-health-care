import { PrismaClient, UserRole, PatientGender, AllergySeverity, VerificationStatus, PrecautionType, IntakeTiming, ConsultationStatus, DiagnosisType, PrescriptionStatus, FollowUpStatus, FollowUpPriority, TreatmentConditionStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Create or find default clinic
  const clinic = await prisma.clinic.upsert({
    where: { id: 'clinic-siddhacare-default' },
    update: {},
    create: {
      id: 'clinic-siddhacare-default',
      name: 'SiddhaCare Clinic',
      registrationNumber: 'AYUSH-TN-2021-CL-0042',
      tagline: 'Traditional Siddha Healing with Digital Care',
      phone: '+91 94441 23456',
      email: 'clinic@siddhahealth.local',
      address: '14, Anna Salai, Guindy',
      city: 'Chennai',
      state: 'Tamil Nadu',
      postalCode: '600032',
    },
  });

  console.log('✅ Clinic established:', clinic.name);

  // 2. Doctor account (Dr. Rajan as in reference design)
  const passwordHash = await bcrypt.hash('Password@123', 10);
  const doctorUser = await prisma.user.upsert({
    where: { email: 'dr.rajan@siddhahealth.local' },
    update: { passwordHash },
    create: {
      email: 'dr.rajan@siddhahealth.local',
      passwordHash,
      role: UserRole.DOCTOR,
      clinicId: clinic.id,
      isActive: true,
    },
  });

  const doctorProfile = await prisma.doctor.upsert({
    where: { userId: doctorUser.id },
    update: {},
    create: {
      userId: doctorUser.id,
      fullName: 'Dr. Rajan',
      tamilName: 'டாக்டர் ராஜன்',
      qualification: 'B.S.M.S., M.D (Siddha)',
      registrationNumber: 'TN-SID-2018-8421',
      specialization: 'Siddha Physician & Kayakarpam Specialist',
      phone: '+91 98400 98765',
      bio: 'Classical Siddha physician specializing in Vatha disorders, chronic respiratory ailments, and Panchakarma therapies with over 12 years of clinical practice.',
    },
  });

  console.log('✅ Doctor created:', doctorProfile.fullName);

  // 3. Verified Siddha Diseases
  const diseasesData = [
    {
      code: 'DIS-001',
      englishName: 'Joint Pain (Vatha Type)',
      tamilName: 'கீழ் வாதம் / வலி அழல் நோய்',
      description: 'Pain, stiffness, and restriction of motion in weight-bearing joints predominantly governed by deranged Vatha humour.',
      medicalNotes: 'Standard therapeutic principle: Vatha samanam using internal tailams, chooranams, and external fomentation.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Materia Medica / Gunapadam - Special Medicine, Dept of AYUSH',
    },
    {
      code: 'DIS-002',
      englishName: 'Sinusitis (Peenisam)',
      tamilName: 'பீனிசம்',
      description: 'Chronic or recurrent inflammation of the nasal mucosa and paranasal sinuses marked by Kapha vitiation.',
      medicalNotes: 'Nasiyam (nasal instillation) and inhalation of steam with thailam recommended.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Yugi Vaidya Chinthamani',
    },
    {
      code: 'DIS-003',
      englishName: 'Gastritis (Gunmam)',
      tamilName: 'குன்மம் (பித்த குன்மம்)',
      description: 'Acid peptic disorder characterized by burning epigastric pain, sour eructation, and delayed digestion due to vitiated Pitham.',
      medicalNotes: 'Cooling carminative herbs and dietary regimen (Pathiyam) avoiding sour, pungent foods.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Clinical Practice Guidelines for Common Conditions',
    },
    {
      code: 'DIS-004',
      englishName: 'Diabetes Mellitus (Madhumegam)',
      tamilName: 'மதுமேகம் (நீரிழிவு)',
      description: 'Metabolic disorder of impaired glucose utilization associated with Kaba-Pitha imbalance and tissue depletion (Dhadhu asthi).',
      medicalNotes: 'Astringent and bitter herbal formulations with strict lifestyle modifications.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Theraiyar Maha Karisal',
    },
    {
      code: 'DIS-005',
      englishName: 'Bronchial Asthma (Ezhai Noi)',
      tamilName: 'இளைப்பு நோய்',
      description: 'Chronic obstructive airway disease with wheezing, paroxysmal cough, and chest tightness driven by Kapha accumulation.',
      medicalNotes: 'Bronchodilating and expectorant herbomineral formulations.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Agathiyar Vaidya Rathina Churukkam',
    },
  ];

  for (const d of diseasesData) {
    await prisma.disease.upsert({
      where: { code: d.code },
      update: d,
      create: d,
    });
  }

  // 4. Verified Symptoms
  const symptomsData = [
    { code: 'SYM-001', englishName: 'Joint Pain & Stiffness', tamilName: 'மூட்டு வலி மற்றும் விறைப்பு', description: 'Deep aching pain in knees, elbows or spine with morning stiffness' },
    { code: 'SYM-002', englishName: 'Nasal Blockage & Congestion', tamilName: 'மூக்கடைப்பு மற்றும் நீர் வடிதல்', description: 'Difficulty breathing through nasal passages with mucus discharge' },
    { code: 'SYM-003', englishName: 'Epigastric Burning (Heartburn)', tamilName: 'நெஞ்செரிச்சல் மற்றும் ஏப்பம்', description: 'Burning sensation in retrosternal area after meals' },
    { code: 'SYM-004', englishName: 'Excessive Thirst & Dryness', tamilName: 'அதிக தாகம் மற்றும் வறட்சி', description: 'Abnormal dry mouth and frequent water intake requirement' },
    { code: 'SYM-005', englishName: 'Persistent Cough with Phlegm', tamilName: 'கப இருமல்', description: 'Cough with expectoration of thick sputum, worse in early mornings' },
    { code: 'SYM-006', englishName: 'Frontal Headache', tamilName: 'நெற்றித் தலைவலி', description: 'Throbbing pressure pain localized over frontal and maxillary sinuses' },
  ];

  for (const s of symptomsData) {
    await prisma.symptom.upsert({
      where: { code: s.code },
      update: { ...s, verificationStatus: VerificationStatus.VERIFIED },
      create: { ...s, verificationStatus: VerificationStatus.VERIFIED },
    });
  }

  // 5. Verified Classical Medicines
  const medicinesData = [
    {
      code: 'MED-001',
      englishName: 'Amukkara Chooranam',
      tamilName: 'அமுக்கரா சூரணம்',
      formulationType: 'Chooranam (Herbal Powder)',
      ingredients: 'Withania somnifera (Amukkara), Zingiber officinale (Chukku), Piper nigrum (Milagu), Piper longum (Thippili), Elettaria cardamomum (Elam)',
      description: 'Renowned classical rejuvenator (Kayakarpam) strengthening musculoskeletal and nervous systems.',
      approvedIndications: 'Joint pain, generalized debility, insomnia, Vatha disorders.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Formulary of India (Part I, Section 1)',
      instructions: {
        dosageForm: 'Powder',
        minDose: '1',
        maxDose: '2',
        unit: 'gm',
        vehicle: 'Warm milk or honey',
        intakeTiming: IntakeTiming.AFTER_FOOD,
        durationNotes: '30 to 45 days',
      },
      precaution: {
        precautionType: PrecautionType.DIET_RESTRICTION_PATHIYAM,
        description: 'Avoid excessive dry, cold, or stale foods. Restrict bitter gourd and excess alcohol.',
      },
    },
    {
      code: 'MED-002',
      englishName: 'Thirikadugu Chooranam',
      tamilName: 'திரிகடுகு சூரணம்',
      formulationType: 'Chooranam',
      ingredients: 'Chukku (Dried Ginger), Milagu (Black Pepper), Thippili (Long Pepper) in equal parts',
      description: 'Potent digestive stimulant, expectorant, and bioavailability enhancer.',
      approvedIndications: 'Indigestion, sinusitis, cough, sluggish appetite, flatulence.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Formulary of India',
      instructions: {
        dosageForm: 'Powder',
        minDose: '500',
        maxDose: '1000',
        unit: 'mg',
        vehicle: 'Pure honey',
        intakeTiming: IntakeTiming.AFTER_FOOD,
        durationNotes: '10 to 15 days',
      },
      precaution: {
        precautionType: PrecautionType.WARNING,
        description: 'Take strictly in recommended dose; excessive intake may cause gastric irritation in sensitive individuals.',
      },
    },
    {
      code: 'MED-003',
      englishName: 'Seeraga Chooranam',
      tamilName: 'சீரகச் சூரணம்',
      formulationType: 'Chooranam',
      ingredients: 'Cuminum cyminum (Cumin seeds), Citrus lemon juice, refined sugar base',
      description: 'Specific formulation for balancing Pitham and alleviating gastric burning.',
      approvedIndications: 'Acid peptic disorder, nausea, biliousness, burning soles and palms.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Formulary of India',
      instructions: {
        dosageForm: 'Powder',
        minDose: '1',
        maxDose: '2',
        unit: 'gm',
        vehicle: 'Warm water',
        intakeTiming: IntakeTiming.BEFORE_FOOD,
        durationNotes: '20 days',
      },
      precaution: {
        precautionType: PrecautionType.DIET_RESTRICTION_PATHIYAM,
        description: 'Avoid hot spicy chillies, deep-fried items, and highly acidic sour foods.',
      },
    },
    {
      code: 'MED-004',
      englishName: 'Pinda Thailam',
      tamilName: 'பிண்ட தைலம்',
      formulationType: 'Thailam (Medicated Oil)',
      ingredients: 'Rubia cordifolia (Manjistha), Hemidesmus indicus (Nannari), Shorea robusta (Kungiliyam), Beeswax, Sesame oil',
      description: 'Cooling external medicated oil specifically indicated for burning sensation in joints and inflammatory arthritis.',
      approvedIndications: 'Vatha-pitha joint pain, localized swelling, gouty arthritis, burning sensations.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Gunapadam - Thailam section',
      instructions: {
        dosageForm: 'Medicated Oil',
        minDose: '10',
        maxDose: '20',
        unit: 'ml',
        vehicle: 'External application',
        intakeTiming: IntakeTiming.AFTER_FOOD,
        durationNotes: 'Apply gently over affected joints twice daily followed by mild hot water fomentation after 30 minutes.',
      },
      precaution: {
        precautionType: PrecautionType.WARNING,
        description: 'Strictly for external application. Do not apply on open broken skin wounds.',
      },
    },
    {
      code: 'MED-005',
      englishName: 'Nilavembu Kudineer',
      tamilName: 'நிலவேம்பு குடிநீர்',
      formulationType: 'Kudineer (Decoction)',
      ingredients: 'Andrographis paniculata (Nilavembu), Vetiveria zizanioides, Santalum album, Cyperus rotundus, Zingiber officinale',
      description: 'Standard antipyretic, anti-inflammatory, and immune modulating decoction.',
      approvedIndications: 'Febrile conditions, viral body aches, inflammatory joint pains.',
      verificationStatus: VerificationStatus.VERIFIED,
      sourceReference: 'Siddha Formulary of India',
      instructions: {
        dosageForm: 'Decoction',
        minDose: '30',
        maxDose: '60',
        unit: 'ml',
        vehicle: 'Boiled and reduced decoction',
        intakeTiming: IntakeTiming.BEFORE_FOOD,
        durationNotes: '5 to 7 days',
      },
      precaution: {
        precautionType: PrecautionType.WARNING,
        description: 'Administer fresh decoction only; do not consume overnight stored liquid.',
      },
    },
  ];

  for (const m of medicinesData) {
    const { instructions, precaution, ...medBase } = m;
    const med = await prisma.medicine.upsert({
      where: { code: medBase.code },
      update: medBase,
      create: medBase,
    });

    if (instructions) {
      await prisma.medicineInstruction.deleteMany({ where: { medicineId: med.id } });
      await prisma.medicineInstruction.create({
        data: {
          medicineId: med.id,
          ...instructions,
        },
      });
    }

    if (precaution) {
      await prisma.medicinePrecaution.deleteMany({ where: { medicineId: med.id } });
      await prisma.medicinePrecaution.create({
        data: {
          medicineId: med.id,
          ...precaution,
        },
      });
    }
  }

  // 6. Seed Patients (Exact data from Approved Reference Dashboard)
  const patientsSeed = [
    {
      patientCode: 'P-1045',
      fullName: 'Meena Devi',
      dateOfBirth: new Date('1991-04-12'),
      age: 34,
      gender: PatientGender.FEMALE,
      phone: '+91 98401 11223',
      email: 'meenadevi@example.com',
      address: '22, North Mada Street, Mylapore, Chennai',
      bloodGroup: 'B+',
      currentCondition: 'Joint Pain (Vatha Type)',
      treatmentStatus: TreatmentConditionStatus.UNDER_TREATMENT,
      lastConsultationAt: new Date('2025-01-06T10:00:00Z'),
    },
    {
      patientCode: 'P-1044',
      fullName: 'Ramesh Kumar',
      dateOfBirth: new Date('1983-08-19'),
      age: 42,
      gender: PatientGender.MALE,
      phone: '+91 97910 22334',
      email: 'ramesh.k@example.com',
      address: '5B, 3rd Cross Street, T. Nagar, Chennai',
      bloodGroup: 'O+',
      currentCondition: 'Sinusitis',
      treatmentStatus: TreatmentConditionStatus.FOLLOW_UP,
      lastConsultationAt: new Date('2025-01-06T11:30:00Z'),
    },
    {
      patientCode: 'P-1043',
      fullName: 'Suresh Babu',
      dateOfBirth: new Date('1969-02-14'),
      age: 56,
      gender: PatientGender.MALE,
      phone: '+91 94440 33445',
      email: 'sureshbabu@example.com',
      address: '88, GST Road, Tambaram, Chennai',
      bloodGroup: 'A+',
      currentCondition: 'Diabetes (Supportive)',
      treatmentStatus: TreatmentConditionStatus.UNDER_TREATMENT,
      lastConsultationAt: new Date('2025-01-05T14:00:00Z'),
    },
    {
      patientCode: 'P-1042',
      fullName: 'Lalitha',
      dateOfBirth: new Date('1977-11-03'),
      age: 48,
      gender: PatientGender.FEMALE,
      phone: '+91 98840 44556',
      email: 'lalitha.77@example.com',
      address: '12, Velachery Main Road, Chennai',
      bloodGroup: 'AB+',
      currentCondition: 'Gastritis',
      treatmentStatus: TreatmentConditionStatus.NEW,
      lastConsultationAt: new Date('2025-01-04T16:00:00Z'),
    },
    {
      patientCode: 'P-1041',
      fullName: 'Karthik',
      dateOfBirth: new Date('1987-05-20'),
      age: 38,
      gender: PatientGender.MALE,
      phone: '+91 98412 55667',
      email: 'karthik.s@example.com',
      address: '19, 1st Avenue, Anna Nagar, Chennai',
      bloodGroup: 'O+',
      currentCondition: 'Joint Pain (Vatha Type)',
      treatmentStatus: TreatmentConditionStatus.FOLLOW_UP,
      lastConsultationAt: new Date('2024-12-28T10:00:00Z'),
    },
    {
      patientCode: 'P-1040',
      fullName: 'Priya',
      dateOfBirth: new Date('1996-09-15'),
      age: 29,
      gender: PatientGender.FEMALE,
      phone: '+91 94451 66778',
      email: 'priya.n@example.com',
      address: '44, Gandhi Road, Adyar, Chennai',
      bloodGroup: 'B+',
      currentCondition: 'Sinusitis',
      treatmentStatus: TreatmentConditionStatus.FOLLOW_UP,
      lastConsultationAt: new Date('2024-12-29T11:00:00Z'),
    },
    {
      patientCode: 'P-1039',
      fullName: 'Siva Kumar',
      dateOfBirth: new Date('1974-01-30'),
      age: 51,
      gender: PatientGender.MALE,
      phone: '+91 98842 77889',
      email: 'sivakumar@example.com',
      address: '71, Mount Road, Guindy, Chennai',
      bloodGroup: 'A+',
      currentCondition: 'Gastritis',
      treatmentStatus: TreatmentConditionStatus.FOLLOW_UP,
      lastConsultationAt: new Date('2024-12-30T15:30:00Z'),
    },
  ];

  for (const p of patientsSeed) {
    const patient = await prisma.patient.upsert({
      where: { patientCode: p.patientCode },
      update: { ...p, clinicId: clinic.id },
      create: { ...p, clinicId: clinic.id },
    });

    // Seed allergies for Meena Devi
    if (p.patientCode === 'P-1045') {
      await prisma.patientAllergy.deleteMany({ where: { patientId: patient.id } });
      await prisma.patientAllergy.create({
        data: {
          patientId: patient.id,
          allergen: 'Sulphur-based formulations (Gandhaka Parpam)',
          reaction: 'Skin rash and mild urticaria',
          severity: AllergySeverity.MODERATE,
        },
      });
    }
  }

  // 7. Seed Consultations and Prescriptions
  const meena = await prisma.patient.findUnique({ where: { patientCode: 'P-1045' } });
  const dis001 = await prisma.disease.findUnique({ where: { code: 'DIS-001' } });
  const med001 = await prisma.medicine.findUnique({ where: { code: 'MED-001' } });
  const med004 = await prisma.medicine.findUnique({ where: { code: 'MED-004' } });

  if (meena && dis001 && med001 && med004) {
    const consult = await prisma.consultation.upsert({
      where: { consultationNumber: 'C-2025-0106-01' },
      update: {},
      create: {
        clinicId: clinic.id,
        doctorId: doctorProfile.id,
        patientId: meena.id,
        consultationNumber: 'C-2025-0106-01',
        consultationDate: new Date('2025-01-06T10:00:00Z'),
        chiefComplaints: 'Persistent bilateral knee joint pain for 3 months with morning stiffness lasting 45 minutes.',
        clinicalObservations: 'Tenderness over medial joint line of both knees. Mild crepitus on passive flexion. Gait antalgic.',
        naadiNotes: 'Vatha-Pitha Naadi dominant. Vatham prominent (1 Mathirai).',
        tongueExamination: 'Normal pink, slight whitish coating at the root.',
        vitals: { bp: '124/82 mmHg', pulse: '74 bpm', weight: '62 kg', temperature: '98.4 F' },
        status: ConsultationStatus.COMPLETED,
      },
    });

    await prisma.diagnosis.upsert({
      where: { id: `diag-${consult.id}` },
      update: {},
      create: {
        id: `diag-${consult.id}`,
        consultationId: consult.id,
        diseaseId: dis001.id,
        diagnosisType: DiagnosisType.PRIMARY,
        clinicalNotes: 'Vatha Keel Vali with mild Pitta involvement.',
      },
    });

    const prescription = await prisma.prescription.upsert({
      where: { consultationId: consult.id },
      update: {},
      create: {
        consultationId: consult.id,
        patientId: meena.id,
        doctorId: doctorProfile.id,
        prescriptionNumber: 'RX-2025-001045',
        status: PrescriptionStatus.APPROVED,
        approvedAt: new Date('2025-01-06T10:25:00Z'),
        doctorNotes: 'Take medicines punctually with warm milk. Apply Pinda Thailam gently without vigorous friction.',
        dietAdvice: 'Avoid dry, fermented foods, brinjals, sour curd, and tubers. Drink warm cumin water.',
      },
    });

    await prisma.prescriptionItem.deleteMany({ where: { prescriptionId: prescription.id } });
    await prisma.prescriptionItem.createMany({
      data: [
        {
          prescriptionId: prescription.id,
          medicineId: med001.id,
          dosage: '2 grams',
          frequency: '1 - 0 - 1 (Morning and Night)',
          daysCount: 30,
          vehicle: 'Warm cow milk or honey',
          intakeTiming: IntakeTiming.AFTER_FOOD,
          instructions: 'Mix with warm milk and take after breakfast and dinner.',
        },
        {
          prescriptionId: prescription.id,
          medicineId: med004.id,
          dosage: '15 ml',
          frequency: 'External (Twice daily)',
          daysCount: 30,
          vehicle: 'Direct warm application',
          intakeTiming: IntakeTiming.AFTER_FOOD,
          instructions: 'Warm gently and apply over knees 30 minutes before warm water bath.',
        },
      ],
    });
  }

  // 8. Seed Follow-ups (Matching reference UI: Karthik due 07 Jan, Priya due 08 Jan, Siva Kumar due 09 Jan)
  const karthik = await prisma.patient.findUnique({ where: { patientCode: 'P-1041' } });
  const priya = await prisma.patient.findUnique({ where: { patientCode: 'P-1040' } });
  const siva = await prisma.patient.findUnique({ where: { patientCode: 'P-1039' } });

  if (karthik) {
    await prisma.followUp.upsert({
      where: { id: `fu-${karthik.id}` },
      update: {},
      create: {
        id: `fu-${karthik.id}`,
        patientId: karthik.id,
        doctorId: doctorProfile.id,
        scheduledDate: new Date('2025-01-07T09:30:00Z'),
        status: FollowUpStatus.SCHEDULED,
        priority: FollowUpPriority.HIGH,
        reason: 'Joint mobility review and pain severity reassessment',
      },
    });
  }

  if (priya) {
    await prisma.followUp.upsert({
      where: { id: `fu-${priya.id}` },
      update: {},
      create: {
        id: `fu-${priya.id}`,
        patientId: priya.id,
        doctorId: doctorProfile.id,
        scheduledDate: new Date('2025-01-08T10:30:00Z'),
        status: FollowUpStatus.SCHEDULED,
        priority: FollowUpPriority.NORMAL,
        reason: 'Sinus clearance and headache recurrence evaluation',
      },
    });
  }

  if (siva) {
    await prisma.followUp.upsert({
      where: { id: `fu-${siva.id}` },
      update: {},
      create: {
        id: `fu-${siva.id}`,
        patientId: siva.id,
        doctorId: doctorProfile.id,
        scheduledDate: new Date('2025-01-09T14:00:00Z'),
        status: FollowUpStatus.SCHEDULED,
        priority: FollowUpPriority.NORMAL,
        reason: 'Gastritis symptom review after 14-day Seeraga Chooranam course',
      },
    });
  }

  console.log('✅ Initial database seed successfully completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

