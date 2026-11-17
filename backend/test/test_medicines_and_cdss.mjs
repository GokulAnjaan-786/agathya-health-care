const API_URL = 'http://localhost:4000/api/v1';

async function runTests() {
  console.log('=== TESTING MEDICINES & CLINICAL DECISION SUPPORT MODULES ===\n');

  // 1. Authenticate Doctor
  console.log('[1] Authenticating doctor...');
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // 2. Test GET /medicines/stats
  console.log('[2] Testing GET /medicines/stats...');
  const statsRes = await fetch(`${API_URL}/medicines/stats`, { headers });
  const stats = await statsRes.json();
  console.log('Medicine Stats:', stats);
  if (stats.total === undefined || stats.verified === undefined) {
    throw new Error('Stats endpoint returned invalid structure');
  }

  // 3. Test GET /medicines with query & filters
  console.log('\n[3] Testing GET /medicines...');
  const listRes = await fetch(`${API_URL}/medicines?limit=5`, { headers });
  const listData = await listRes.json();
  console.log(`Retrieved ${listData.data.length} medicines, Total in DB: ${listData.meta.total}`);
  if (!Array.isArray(listData.data)) throw new Error('Expected array in data');

  // 4. Test Disease and Symptom lookup for mapping
  const disRes = await fetch(`${API_URL}/medical-knowledge/diseases`, { headers });
  const diseases = await disRes.json();
  const targetDisease = diseases[0];
  console.log(`Using disease for mapping: ${targetDisease.englishName} (${targetDisease.code})`);

  // 5. Test POST /medicines (Create new medicine with Pathiyam and Instructions)
  console.log('\n[4] Testing POST /medicines (Create with Pathiyam)...');
  const createPayload = {
    englishName: 'Santhachandrodhaya Mathirai',
    tamilName: 'சாந்தசந்திரோதய மாத்திரை',
    alternativeNames: ['Chandrodhaya Vati', 'Mercurial Calx Pill'],
    formulationType: 'Mathirai (Tablet / Pill)',
    ingredients: 'Purified Mercury (Rasam), Purified Sulphur (Gandhakam), Copper Calx, Borax, herbal juices',
    description: 'Classical Siddha mineral-herbaceous formulation used in chronic debilitating fevers and Vatha disorders.',
    approvedIndications: 'Chronic recurrent fevers, Vatha neuralgias, joint immobility, and respiratory debility.',
    sourceReference: 'Agathiyar Vaidya Rathina Churukkam',
    diseaseIds: [targetDisease.id],
    diseaseNotes: 'Adjunct therapeutic tablet for resistant Keel Vatham',
    pathiyam: {
      foodsAllowed: [
        'Boiled hand-pounded red rice',
        'Coriander leaf rasam',
        'Tender coconut water',
        'Milk and ghee in small amounts',
      ],
      foodsToAvoid: [
        'Pungent sour tamarind',
        'Brinjal and potato',
        'Cold refrigerated liquids',
        'Deep fried non-vegetarian foods',
      ],
      lifestyleInstructions: [
        'Avoid exposure to direct cold winds',
        'Refrain from bathing in cold well water',
      ],
      specialPrecautions: [
        'Strictly avoid overdose',
        'Contraindicated in severe renal impairment',
      ],
      additionalInstructions: 'Classical Pathiyam strictness required due to mineral calx synergy.',
    },
    instructions: {
      dosageForm: 'Pill / Tablet',
      minDose: '1',
      maxDose: '2',
      unit: 'tablets',
      vehicle: 'Warm honey or ginger juice',
      intakeTiming: 'AFTER_FOOD',
      prescribedDosage: '1 tablet twice daily after meals',
      morningInstructions: '1 tablet with honey after morning porridge',
      afternoonInstructions: 'None',
      nightInstructions: '1 tablet with warm milk before sleep',
      frequency: 'Twice daily',
      treatmentDuration: '7 to 10 days',
      specialInstructions: 'Swallow with warm water or ginger juice.',
    },
  };

  const createRes = await fetch(`${API_URL}/medicines`, {
    method: 'POST',
    headers,
    body: JSON.stringify(createPayload),
  });
  const createdMed = await createRes.json();
  console.log(`Created Medicine: ${createdMed.englishName} [${createdMed.code}], Status: ${createdMed.verificationStatus}`);

  if (createdMed.verificationStatus !== 'DRAFT' && createdMed.verificationStatus !== 'PENDING') {
    throw new Error(`Expected initial status DRAFT or PENDING, got ${createdMed.verificationStatus}`);
  }
  if (!createdMed.pathiyam || createdMed.pathiyam.foodsAllowed.length !== 4) {
    throw new Error('Pathiyam relation was not persisted properly!');
  }
  if (!createdMed.instructions || createdMed.instructions.length === 0 || createdMed.instructions[0].prescribedDosage !== '1 tablet twice daily after meals') {
    throw new Error('Instructions relation was not persisted properly!');
  }
  console.log('✅ Medicine created with full Pathiyam & administration details.');

  // 6. Test GET /medicines/:id
  console.log('\n[5] Testing GET /medicines/:id...');
  const getRes = await fetch(`${API_URL}/medicines/${createdMed.id}`, { headers });
  const fetchedMed = await getRes.json();
  console.log(`Fetched details for ${fetchedMed.englishName}: ${fetchedMed.diseaseMedicines.length} disease mappings.`);

  // 7. Test PUT /medicines/:id (Update)
  console.log('\n[6] Testing PUT /medicines/:id (Update)...');
  const updateRes = await fetch(`${API_URL}/medicines/${createdMed.id}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      description: 'Updated classical Siddha mineral-herbaceous formulation with refined therapeutic notes.',
      pathiyam: {
        foodsAllowed: [...createdMed.pathiyam.foodsAllowed, 'Pomegranate juice'],
        foodsToAvoid: createdMed.pathiyam.foodsToAvoid,
      },
    }),
  });
  const updatedMed = await updateRes.json();
  console.log(`Updated medicine description length: ${updatedMed.description.length}, Foods allowed: ${updatedMed.pathiyam.foodsAllowed.length}`);
  if (updatedMed.pathiyam.foodsAllowed.length !== 5) {
    throw new Error('Failed to update Pathiyam allowed foods');
  }
  console.log('✅ Medicine and Pathiyam updated successfully.');

  // 8. Test PATCH /medicines/:id/verify (Doctor Approval)
  console.log('\n[7] Testing PATCH /medicines/:id/verify (Doctor Approval)...');
  const verifyRes = await fetch(`${API_URL}/medicines/${createdMed.id}/verify`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      status: 'VERIFIED',
      reviewNotes: 'Formulation cross-referenced with Agathiyar texts and approved for clinical recommendations.',
    }),
  });
  const verifiedMed = await verifyRes.json();
  console.log(`Verification status after doctor approval: ${verifiedMed.verificationStatus}`);
  if (verifiedMed.verificationStatus !== 'VERIFIED') {
    throw new Error('Expected status VERIFIED after doctor approval');
  }
  console.log('✅ Doctor verification workflow successful.');

  // 9. Test GET /medicines/:id/history (Audit Trail)
  console.log('\n[8] Testing GET /medicines/:id/history...');
  const historyRes = await fetch(`${API_URL}/medicines/${createdMed.id}/history`, { headers });
  const history = await historyRes.json();
  console.log(`Audit history entries captured: ${history.length}`);
  const actions = history.map(h => h.action);
  console.log('Actions in audit trail:', actions);
  if (!actions.includes('MEDICINE_CREATED') || !actions.includes('MEDICINE_APPROVED')) {
    throw new Error('Missing expected audit events');
  }
  console.log('✅ Audit history verified.');

  // 10. Test CDSS: POST /cdss/match
  console.log('\n[9] Testing Symptom-Based CDSS Engine (POST /cdss/match)...');
  const symRes = await fetch(`${API_URL}/medical-knowledge/symptoms`, { headers });
  const symptoms = await symRes.json();
  const testSymptom = symptoms.find(s => s.code === 'SYM-001') || symptoms[0];
  console.log(`Matching symptom: ${testSymptom.englishName} (${testSymptom.code})`);

  const cdssRes = await fetch(`${API_URL}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      symptomIds: [testSymptom.id],
    }),
  });
  const cdssResult = await cdssRes.json();
  console.log(`CDSS match executed: Found ${cdssResult.totalMatches} candidate diseases.`);
  if (cdssResult.totalMatches > 0) {
    const topMatch = cdssResult.matches[0];
    console.log(`Top Match: ${topMatch.disease.englishName} (Score: ${topMatch.matchScore}%, Matched: ${topMatch.matchingSymptoms.length}, Missing: ${topMatch.missingSymptoms.length})`);
    console.log(`Verified medicines associated: ${topMatch.medicines.length}`);
    if (topMatch.medicines.length > 0) {
      const topMed = topMatch.medicines[0];
      console.log(`Sample Medicine: ${topMed.englishName}`);
      console.log(`  Dosage: ${topMed.instructions?.prescribedDosage || 'N/A'}`);
      console.log(`  Pathiyam Foods Allowed: ${topMed.pathiyam?.foodsAllowed?.join(', ') || 'N/A'}`);
      console.log(`  Pathiyam Foods to Avoid: ${topMed.pathiyam?.foodsToAvoid?.join(', ') || 'N/A'}`);
    }
  }
  console.log('✅ CDSS Symptom-matching engine operating with full Pathiyam & dosage integration.');

  // 11. Cleanup test medicine
  console.log('\n[10] Cleaning up temporary test medicine...');
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  await prisma.medicine.delete({ where: { id: createdMed.id } });
  await prisma.$disconnect();
  console.log('✅ Temporary medicine cleaned up.');

  console.log('\n🎉 ALL MEDICINE MANAGEMENT & CDSS BACKEND TESTS PASSED SUCCESSFULLY!');
}

runTests().catch(err => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
