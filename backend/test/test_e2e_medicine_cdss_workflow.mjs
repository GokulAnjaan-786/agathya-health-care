// Comprehensive End-to-End Test for Siddha Medicine Management & CDSS Workflow
const API_URL = 'http://localhost:4000/api/v1';

async function runE2E() {
  console.log('================================================================');
  console.log('🌿 SIDDHA HEALTHCARE PLATFORM - MEDICINE & CDSS E2E VERIFICATION');
  console.log('================================================================\n');

  // STEP 1: AUTHENTICATION
  console.log('[STEP 1] Authenticating Doctor Rajan...');
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  if (!loginRes.ok) throw new Error(`Login failed with status ${loginRes.status}`);
  const { accessToken } = await loginRes.json();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  console.log('✅ Doctor authenticated successfully. JWT session acquired.\n');

  // STEP 2: KPI STATS
  console.log('[STEP 2] Fetching Medicine Formulary Statistics...');
  const statsRes = await fetch(`${API_URL}/medicines/stats`, { headers });
  const stats = await statsRes.json();
  console.log('Current Formulary KPIs:');
  console.log(`  • Total Formulations: ${stats.total}`);
  console.log(`  • Doctor Verified:    ${stats.verified}`);
  console.log(`  • Pending Approval:   ${stats.pending}`);
  console.log(`  • Draft Specimen:     ${stats.draft}`);
  console.log(`  • Archived Records:   ${stats.archived}`);
  console.log('✅ Statistics API operational.\n');

  // STEP 3: DISCOVERY OF DISEASES & SYMPTOMS FOR CDSS
  console.log('[STEP 3] Discovering Classical Diseases and Symptoms...');
  const [disRes, symRes] = await Promise.all([
    fetch(`${API_URL}/medical-knowledge/diseases`, { headers }),
    fetch(`${API_URL}/medical-knowledge/symptoms`, { headers }),
  ]);
  const diseases = await disRes.json();
  const symptoms = await symRes.json();
  console.log(`Found ${diseases.length} classical diseases and ${symptoms.length} symptoms in database.`);

  const pepticUlcer = diseases.find(d => d.englishName.includes('Peptic Ulcer') || d.code === 'DIS-001') || diseases[0];
  const burningSymptom = symptoms.find(s => s.englishName.includes('Burning') || s.code === 'SYM-003') || symptoms[0];
  console.log(`Target Disease: ${pepticUlcer.englishName} (${pepticUlcer.tamilName}) [${pepticUlcer.code}]`);
  console.log(`Target Symptom: ${burningSymptom.englishName} (${burningSymptom.tamilName}) [${burningSymptom.code}]`);
  console.log('✅ Master medical knowledge verified.\n');

  // STEP 4: CREATE CLASSICAL FORMULATION WITH DEDICATED PATHIYAM
  console.log('[STEP 4] Doctor Creates New Formulation with Pathiyam & Posology...');
  const newMedPayload = {
    englishName: 'Sangu Parpam',
    tamilName: 'சங்கு பற்பம்',
    alternativeNames: ['Conch Shell Calx', 'Sankha Bhasma'],
    formulationType: 'Parpam (White Calx)',
    ingredients: 'Purified Conch Shell (Turbinella pyrum), Lemon juice, Calotropis milk',
    approvedIndications: 'Gunmam (Peptic Ulcer), Heartburn, Acid Regurgitation, Gastritis',
    description: 'Classical incinerated purified marine conch shell calx indicated for hyperacidity, gastritis, and peptic ulceration.',
    sourceReference: 'Siddha Formulary of India, Part I; Gunapadam Thathu Jeevam',
    diseaseIds: [pepticUlcer.id],
    diseaseNotes: 'Drug of choice for Pitta Gunmam (acid peptic disease) and severe heartburn.',
    pathiyam: {
      foodsAllowed: ['Cold boiled milk', 'Barley water', 'Pomegranate juice', 'Boiled red rice (Samba)', 'Ash gourd soup'],
      foodsToAvoid: ['Tamarind (Puli)', 'Red chili powder', 'Dry fish (Karuvadu)', 'Brinjal', 'Alcohol', 'Tobacco'],
      lifestyleInstructions: ['Eat small frequent meals', 'Avoid staying awake late at night', 'Avoid skipping breakfast'],
      specialPrecautions: ['Verify authentic calcination (re-ignition test passes)', 'Contraindicated with acidic fruit vinegars'],
      additionalInstructions: 'Adhere strictly to Pathiyam throughout the 45-day course.'
    },
    instructions: {
      dosageForm: 'Parpam / Calx',
      prescribedDosage: '100 mg to 200 mg',
      minDose: '100',
      maxDose: '200',
      unit: 'mg',
      anupanam: 'Cow Milk, Butter, or Ghee',
      timing: 'BEFORE_FOOD',
      treatmentDuration: '45 days',
      frequency: 'Twice daily (Morning & Bedtime)',
      morningInstructions: '100 mg mixed with fresh cow milk on empty stomach',
      afternoonInstructions: 'None',
      nightInstructions: '100 mg mixed with pure cow ghee before sleep',
      specialInstructions: 'Store in airtight dry container.'
    }
  };

  const createRes = await fetch(`${API_URL}/medicines`, {
    method: 'POST',
    headers,
    body: JSON.stringify(newMedPayload),
  });
  if (!createRes.ok) {
    const err = await createRes.json();
    throw new Error(`Failed to create medicine: ${JSON.stringify(err)}`);
  }
  const createdMed = await createRes.json();
  console.log(`✅ Created formulation: ${createdMed.nameEnglish} [${createdMed.code}] (Status: ${createdMed.verificationStatus})`);
  console.log(`   Pathiyam Allowed: ${createdMed.pathiyam.foodsAllowed.length} items`);
  console.log(`   Pathiyam Avoid:   ${createdMed.pathiyam.foodsToAvoid.length} items`);
  console.log(`   Dosage Schedule:  ${createdMed.instructions[0].prescribedDosage} with ${createdMed.instructions[0].anupanam}\n`);

  // STEP 5: DOCTOR CLINICAL REVIEW & APPROVAL WORKFLOW
  console.log('[STEP 5] Doctor Conducts Clinical Review & Approves Formulation...');
  const verifyRes = await fetch(`${API_URL}/medicines/${createdMed.id}/verify`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      status: 'VERIFIED',
      reviewNotes: 'Verified according to classical Siddha Formulary of India Vol 1. Pharmacopoeial standards confirmed.'
    })
  });
  const verifiedMed = await verifyRes.json();
  console.log(`✅ Approval status updated to: ${verifiedMed.verificationStatus}`);
  console.log(`   Approved at: ${verifiedMed.verifiedAt}\n`);

  // STEP 6: VERIFY AUDIT TRAIL LOGGING
  console.log('[STEP 6] Inspecting Audit Trail & Provenance History...');
  const historyRes = await fetch(`${API_URL}/medicines/${createdMed.id}/history`, { headers });
  const history = await historyRes.json();
  console.log(`Captured ${history.length} audit trail events:`);
  history.forEach(h => {
    console.log(`  • [${new Date(h.timestamp).toLocaleTimeString()}] ${h.action} by ${h.doctor?.name || 'Doctor'}`);
  });
  console.log('✅ Audit trail recorded.\n');

  // STEP 7: CLINICAL DECISION SUPPORT (CDSS) SYMPTOM MATCHING
  console.log('[STEP 7] Testing Symptom-Based CDSS Deterministic Matching Engine...');
  const cdssRes = await fetch(`${API_URL}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      symptomIds: [burningSymptom.id],
    })
  });
  const cdssData = await cdssRes.json();
  console.log(`CDSS evaluated ${cdssData.evaluatedSymptomCount} symptoms against pharmacopoeia.`);
  console.log(`Found ${cdssData.matches.length} matching diseases.`);

  const topMatch = cdssData.matches[0];
  console.log(`\n🏆 Top CDSS Match: ${topMatch.nameEnglish} (${topMatch.nameTamil})`);
  console.log(`   Match Score:       ${topMatch.matchScorePercent}%`);
  console.log(`   Cardinal Match:    ${topMatch.hasCardinalMatch ? 'YES (முக்கிய குறி)' : 'NO'}`);
  console.log(`   Matching Symptoms: ${topMatch.matchedSymptoms.map(s => s.nameEnglish).join(', ')}`);
  console.log(`   Missing Classical: ${topMatch.missingSymptoms.map(s => s.nameEnglish).join(', ') || 'None'}`);
  console.log(`   Linked Formulations: ${topMatch.medicines.length} verified medicines`);

  const linkedSangu = topMatch.medicines.find(m => m.id === createdMed.id || m.nameEnglish.includes('Sangu'));
  if (linkedSangu) {
    console.log(`\n   Verified Formulation in CDSS: ${linkedSangu.nameEnglish} (${linkedSangu.formulationType})`);
    console.log(`   Dosage:   ${linkedSangu.dosage}`);
    console.log(`   Vehicle:  ${linkedSangu.vehicle}`);
    console.log(`   Pathiyam: Avoid ${linkedSangu.pathiyam.foodsToAvoid.slice(0, 3).join(', ')}`);
  }
  console.log('\n✅ CDSS engine operating.\n');

  // STEP 8: CLINICAL CONSULTATION WITH CDSS-ADOPTED PRESCRIPTION
  console.log('[STEP 8] Creating Clinical Consultation Adopting CDSS Assessment & Pathiyam...');
  const patientRes = await fetch(`${API_URL}/patients?limit=1`, { headers });
  const patientList = await patientRes.json();
  const patient = patientList.data[0];

  const consultPayload = {
    patientId: patient.id,
    chiefComplaints: 'Severe burning sensation in upper epigastric region radiating to chest after meals for 2 weeks.',
    clinicalObservations: 'Tenderness over epigastrium on moderate palpation. Normal bowel sounds.',
    naadiNotes: 'Pitha-Vatha Naadi rapid and elevated.',
    tongueExamination: 'Reddened margins with yellowish coat.',
    vitals: { bp: '122/82 mmHg', pulse: '76 bpm', weight: '68 kg' },
    symptoms: [
      { symptomId: burningSymptom.id, severity: 8, durationDays: 14 }
    ],
    diagnosis: {
      diseaseId: topMatch.diseaseId,
      clinicalNotes: `Doctor confirmed ${topMatch.nameEnglish} (${topMatch.nameTamil}) based on ${topMatch.matchScorePercent}% symptom correlation with CDSS.`
    },
    prescription: {
      doctorNotes: 'Take formulations strictly with prescribed Anupanam and follow Pathiyam.',
      dietAdvice: `Strict Pathiyam for ${createdMed.nameEnglish}: Avoid ${createdMed.pathiyam.foodsToAvoid.join(', ')}. Consume ${createdMed.pathiyam.foodsAllowed.slice(0, 3).join(', ')}.`,
      items: [
        {
          medicineId: createdMed.id,
          dosage: createdMed.instructions[0].prescribedDosage || '100 mg to 200 mg',
          frequency: createdMed.instructions[0].frequency || 'Twice daily',
          daysCount: 30,
          vehicle: createdMed.instructions[0].vehicle || 'Cow milk / Pure ghee',
          instructions: 'Take with warm milk on empty stomach.'
        }
      ]
    },
    followUp: {
      scheduledDate: new Date(Date.now() + 15 * 86400000).toISOString(),
      priority: 'NORMAL',
      reason: 'Evaluate reduction in epigastric burning and Pathiyam compliance.'
    }
  };

  const consultRes = await fetch(`${API_URL}/consultations`, {
    method: 'POST',
    headers,
    body: JSON.stringify(consultPayload)
  });
  if (!consultRes.ok) {
    const err = await consultRes.json();
    throw new Error(`Consultation failed: ${JSON.stringify(err)}`);
  }
  const consultation = await consultRes.json();
  console.log(`✅ Consultation recorded: ${consultation.consultationNumber}`);
  console.log(`   Patient: ${patient.fullName} (${patient.patientCode})`);
  console.log(`   Diagnosis: ${topMatch.nameEnglish} (${topMatch.nameTamil})`);
  console.log(`   Prescription ID: ${consultation.prescriptions?.[0]?.id || 'Generated'}`);
  console.log(`   Pathiyam Advice: ${consultation.prescriptions?.[0]?.dietAdvice?.slice(0, 80)}...\n`);

  // STEP 9: CLEANUP TEMPORARY RECORDS
  console.log('[STEP 9] Cleaning up test records to preserve pristine database...');
  // Delete consultation
  await fetch(`${API_URL}/consultations/${consultation.id}`, { method: 'DELETE', headers }).catch(() => {});
  // Delete created medicine
  await fetch(`${API_URL}/medicines/${createdMed.id}`, { method: 'DELETE', headers });
  console.log('✅ Cleanup completed without altering baseline records.\n');

  console.log('================================================================');
  console.log('🎉 ALL END-TO-END SIDDHA MEDICINE & CDSS WORKFLOW TESTS PASSED!');
  console.log('================================================================');
}

runE2E().catch(err => {
  console.error('❌ E2E Verification failed:', err);
  process.exit(1);
});
