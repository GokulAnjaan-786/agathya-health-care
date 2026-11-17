const API_BASE = 'http://localhost:4000/api/v1';

async function main() {
  console.log('--- 1. Login ---');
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

  console.log('\n--- 2. Fetch Symptoms ---');
  const symptoms = await fetch(`${API_BASE}/medical-knowledge/symptoms`, { headers }).then(r => r.json());
  const symMap = new Map(symptoms.map(s => [s.code, s]));
  console.log('Symptoms count:', symptoms.length);

  console.log('\n--- 3. Scenario: Joint Pain (DIS-001) with SYM-001 ---');
  const sym1 = symMap.get('SYM-001');
  const res1 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [sym1.id] })
  }).then(r => r.json());
  console.log('Status:', res1.status);
  console.log('Total matches:', res1.totalMatches);
  const match1 = res1.matches[0];
  console.log('Top match:', match1.nameEnglish, `(Coverage: ${match1.coverageScore}%)`);
  console.log('Explanation:', match1.explanation);
  console.log('Has verified medicines:', match1.hasVerifiedMedicines);
  console.log('Medicines count:', match1.medicines.length);
  if (match1.medicines.length > 0) {
    const m = match1.medicines[0];
    console.log('  Medicine sample:', m.nameEnglish, `(${m.formulationType})`);
    console.log('  Dosage:', m.dosage, '| Vehicle:', m.vehicle, '| Timing:', m.timing);
    console.log('  Pathiyam avoid:', m.pathiyam?.avoidedFoods);
    console.log('  Pathiyam allow:', m.pathiyam?.allowedFoods);
  }

  console.log('\n--- 4. Scenario: Sinusitis (DIS-002) with 1 present (SYM-002) and 1 unassessed (SYM-006) ---');
  const sym2 = symMap.get('SYM-002');
  const res2 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [sym2.id] })
  }).then(r => r.json());
  const match2 = res2.matches[0];
  console.log('Top match:', match2.nameEnglish, `(Coverage: ${match2.coverageScore}%)`);
  console.log('Explanation:', match2.explanation);
  console.log('Unassessed count:', match2.unassessedSymptoms.length);

  console.log('\n--- 5. Scenario: Sinusitis (DIS-002) with both mapped symptoms (SYM-002 + SYM-006) ---');
  const sym6 = symMap.get('SYM-006');
  const res2Full = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [sym2.id, sym6.id] })
  }).then(r => r.json());
  const match2Full = res2Full.matches[0];
  console.log('Top match:', match2Full.nameEnglish, `(Coverage: ${match2Full.coverageScore}%)`);
  console.log('Explanation:', match2Full.explanation);

  console.log('\n--- 6. Scenario: Disease with NO verified medicines (Diabetes DIS-004 with SYM-004) ---');
  const sym4 = symMap.get('SYM-004');
  const res4 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [sym4.id] })
  }).then(r => r.json());
  const match4 = res4.matches[0];
  console.log('Top match:', match4.nameEnglish, `(Coverage: ${match4.coverageScore}%)`);
  console.log('Has verified medicines:', match4.hasVerifiedMedicines);
  console.log('Notice:', match4.noMedicineNotice);

  console.log('\n--- 7. Scenario: Explicitly absent symptoms (SYM-002 cardinal absent) ---');
  const resAbsent = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [sym6.id], absentSymptomIds: [sym2.id] })
  }).then(r => r.json());
  const matchAbsent = resAbsent.matches[0];
  console.log('Top match:', matchAbsent.nameEnglish, `(Coverage: ${matchAbsent.coverageScore}%)`);
  console.log('Cardinal absent flag:', matchAbsent.cardinalAbsent);
  console.log('Explanation:', matchAbsent.explanation);

  console.log('\n--- 8. Scenario: Zero symptoms / No mappings ---');
  const resZero = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ presentSymptomIds: [] })
  }).then(r => r.json());
  console.log('Zero symptoms status:', resZero.status, '| message:', resZero.message);

  console.log('\n--- 9. Test Consultation Intelligence Endpoint ---');
  // Fetch existing consultations
  const consultList = await fetch(`${API_BASE}/consultations?limit=1`, { headers }).then(r => r.json());
  if (consultList.data && consultList.data.length > 0) {
    const cId = consultList.data[0].id;
    const intel = await fetch(`${API_BASE}/consultations/${cId}/intelligence`, { headers }).then(r => r.json());
    console.log(`Consultation ${consultList.data[0].consultationNumber} intelligence loaded:`);
    console.log('Snapshot ID:', intel.snapshot?.snapshotId);
    console.log('Algorithm version:', intel.snapshot?.algorithmVersion);
    console.log('Matches in snapshot:', intel.snapshot?.matches?.length);
  }
}

main().catch(console.error);

