const API_BASE = 'http://localhost:4000/api/v1';

async function main() {
  console.log('====================================================');
  console.log('   SIDDHA CLINICAL INTELLIGENCE VERIFICATION SUITE   ');
  console.log('====================================================\n');

  // Authenticate
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'dr.rajan@siddhahealth.local',
      password: 'Password@123',
    }),
  }).then(r => r.json());
  const token = loginRes.accessToken;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  // Load Symptoms
  const symptoms = await fetch(`${API_BASE}/medical-knowledge/symptoms`, { headers }).then(r => r.json());
  const symByCode = {};
  for (const s of symptoms) symByCode[s.code] = s;

  console.log(`Loaded ${symptoms.length} symptoms from verified database.`);

  let testsPassed = 0;
  let testsTotal = 8;

  // SCENARIO 1: Patient with symptoms matching verified disease (Joint Pain -> Amukkara Chooranam, Pinda Thailam)
  console.log('\n--- SCENARIO 1: Joint Pain Matching Verified Disease & Formulations ---');
  const s1Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [symByCode['SYM-001'].id] })
  }).then(r => r.json());

  const s1Match = s1Res.matches?.find(m => m.diseaseCode === 'DIS-001');
  if (s1Match && s1Match.hasVerifiedMedicines && s1Match.medicines.some(m => m.nameEnglish.includes('Amukkara') || m.nameEnglish.includes('Pinda'))) {
    console.log('✓ Scenario 1 PASSED: Matched Joint Pain (DIS-001) with coverage:', `${s1Match.coverageScore}%`);
    console.log('  Formulations found:', s1Match.medicines.map(m => m.nameEnglish).join(', '));
    console.log('  Rationale:', s1Match.explanation);
    testsPassed++;
  } else {
    console.error('✗ Scenario 1 FAILED:', s1Res);
  }

  // SCENARIO 2: Disease with multiple mapped symptoms (Sinusitis: Nasal Congestion + Frontal Headache)
  console.log('\n--- SCENARIO 2: Disease with Multiple Mapped Symptoms (Sinusitis DIS-002) ---');
  const s2Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [symByCode['SYM-002'].id, symByCode['SYM-006'].id] })
  }).then(r => r.json());

  const s2Match = s2Res.matches?.find(m => m.diseaseCode === 'DIS-002');
  if (s2Match && s2Match.coverageScore === 100 && s2Match.matchedCount === 2) {
    console.log('✓ Scenario 2 PASSED: 100% database coverage when both mapped symptoms present.');
    console.log('  Rationale:', s2Match.explanation);
    testsPassed++;
  } else {
    console.error('✗ Scenario 2 FAILED:', s2Res);
  }

  // SCENARIO 3: Disease with associated verified medicine (Gastritis DIS-003 -> Seeraga Chooranam with Pathiyam)
  console.log('\n--- SCENARIO 3: Disease with Associated Verified Medicine & Complete Monograph ---');
  const s3Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [symByCode['SYM-003'].id] })
  }).then(r => r.json());

  const s3Match = s3Res.matches?.find(m => m.diseaseCode === 'DIS-003');
  const s3Med = s3Match?.medicines?.[0];
  if (s3Med && s3Med.dosage && s3Med.vehicle && s3Med.pathiyam?.avoidedFoods) {
    console.log('✓ Scenario 3 PASSED: Verified medicine retrieved with complete posology & Pathiyam:');
    console.log('  Medicine:', s3Med.nameEnglish, `(${s3Med.formulationType})`);
    console.log('  Dosage:', s3Med.dosage, '| Anupanam:', s3Med.vehicle, '| Timing:', s3Med.timing);
    console.log('  Pathiyam Avoid:', s3Med.pathiyam.avoidedFoods);
    console.log('  Pathiyam Allowed:', s3Med.pathiyam.allowedFoods);
    testsPassed++;
  } else {
    console.error('✗ Scenario 3 FAILED:', s3Match);
  }

  // SCENARIO 4: Disease with NO associated verified medicine (Diabetes DIS-004 with SYM-004)
  console.log('\n--- SCENARIO 4: Disease with NO Associated Verified Medicine (DIS-004) ---');
  const s4Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [symByCode['SYM-004'].id] })
  }).then(r => r.json());

  const s4Match = s4Res.matches?.find(m => m.diseaseCode === 'DIS-004');
  if (s4Match && s4Match.hasVerifiedMedicines === false && s4Match.noMedicineNotice.includes('No verified medicine mapping is available')) {
    console.log('✓ Scenario 4 PASSED: Explicit notice displayed for unmapped medicine disease:');
    console.log('  Notice:', `"${s4Match.noMedicineNotice}"`);
    console.log('  hasVerifiedMedicines:', s4Match.hasVerifiedMedicines);
    testsPassed++;
  } else {
    console.error('✗ Scenario 4 FAILED:', s4Match);
  }

  // SCENARIO 5: Patient with symptoms having no database mapping
  console.log('\n--- SCENARIO 5: Patient with Symptoms Having No Database Mapping ---');
  const s5Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      customSymptoms: [{ name: 'Atypical diffuse scalp numbness', isAbsent: false }]
    })
  }).then(r => r.json());

  if (s5Res.totalMatches === 0 && s5Res.status === 'NO_DATABASE_MAPPINGS') {
    console.log('✓ Scenario 5 PASSED: Handled cleanly without errors or crash:');
    console.log('  Status:', s5Res.status);
    console.log('  Message:', s5Res.message);
    testsPassed++;
  } else {
    console.error('✗ Scenario 5 FAILED:', s5Res);
  }

  // SCENARIO 6: Patient with explicitly absent symptoms
  console.log('\n--- SCENARIO 6: Patient with Explicitly Absent Symptoms ---');
  const s6Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      presentSymptomIds: [symByCode['SYM-006'].id], // Frontal headache present
      absentSymptomIds: [symByCode['SYM-002'].id]   // Nasal congestion absent (cardinal sign for Sinusitis)
    })
  }).then(r => r.json());

  const s6Match = s6Res.matches?.find(m => m.diseaseCode === 'DIS-002');
  if (s6Match && s6Match.cardinalAbsent === true && s6Match.explanation.includes('confirmed absent')) {
    console.log('✓ Scenario 6 PASSED: Explicitly absent symptoms tracked with cardinal alert:');
    console.log('  cardinalAbsent flag:', s6Match.cardinalAbsent);
    console.log('  Rationale:', s6Match.explanation);
    testsPassed++;
  } else {
    console.error('✗ Scenario 6 FAILED:', s6Match);
  }

  // SCENARIO 7: Patient with unassessed symptoms
  console.log('\n--- SCENARIO 7: Patient with Unassessed Symptoms ---');
  const s7Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      presentSymptomIds: [symByCode['SYM-002'].id], // Only 1 of 2 assessed for Sinusitis
      absentSymptomIds: []
    })
  }).then(r => r.json());

  const s7Match = s7Res.matches?.find(m => m.diseaseCode === 'DIS-002');
  if (s7Match && s7Match.unassessedSymptoms?.length === 1 && s7Match.unassessedSymptoms[0].code === 'SYM-006') {
    console.log('✓ Scenario 7 PASSED: Unassessed classical symptoms accurately isolated:');
    console.log('  Unassessed signs:', s7Match.unassessedSymptoms.map(s => `${s.code}: ${s.nameEnglish}`).join(', '));
    console.log('  Rationale:', s7Match.explanation);
    testsPassed++;
  } else {
    console.error('✗ Scenario 7 FAILED:', s7Match);
  }

  // SCENARIO 8: Patient with multiple possible disease matches
  console.log('\n--- SCENARIO 8: Patient with Multiple Possible Disease Matches ---');
  const s8Res = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      presentSymptomIds: [symByCode['SYM-001'].id, symByCode['SYM-003'].id] // Joint Pain + Heartburn
    })
  }).then(r => r.json());

  if (s8Res.totalMatches >= 2) {
    console.log(`✓ Scenario 8 PASSED: Successfully ranked multiple matches (${s8Res.totalMatches} candidate diseases):`);
    for (const m of s8Res.matches) {
      console.log(`  - [${m.diseaseCode}] ${m.nameEnglish} (Coverage: ${m.coverageScore}%, Cardinal: ${m.hasCardinalMatch})`);
    }
    testsPassed++;
  } else {
    console.error('✗ Scenario 8 FAILED:', s8Res);
  }

  console.log('\n====================================================');
  console.log(`   TEST RESULTS: ${testsPassed} OF ${testsTotal} SCENARIOS PASSED   `);
  console.log('====================================================\n');
}

main().catch(console.error);

