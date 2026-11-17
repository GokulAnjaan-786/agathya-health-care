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
  const token = loginRes.accessToken || loginRes.access_token;
  if (!token) throw new Error('Failed to get token: ' + JSON.stringify(loginRes));
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };
  console.log('Logged in as Dr. Rajan. Token received.');

  console.log('\n--- 2. Fetch Symptoms ---');
  const symRes = await fetch(`${API_BASE}/medical-knowledge/symptoms`, { headers }).then(r => r.json());
  console.log('Symptoms retrieved:', symRes.length);
  for (const s of symRes) {
    console.log(`- ${s.code}: ${s.englishName} (ID: ${s.id})`);
  }

  console.log('\n--- 3. Test CDSS Match with SYM-001 (Joint Pain & Stiffness) ---');
  const sym1 = symRes.find(s => s.code === 'SYM-001');
  const match1 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symptomIds: [sym1.id] }),
  }).then(r => r.json());
  console.log('CDSS match result count:', match1.matches?.length);
  console.log('Top match disease:', match1.matches?.[0]?.disease?.englishName);
  console.log('Match score:', match1.matches?.[0]?.matchScore);
  console.log('Medicines in match 1:', match1.matches?.[0]?.medicines?.map(m => m.nameEnglish || m.englishName));

  console.log('\n--- 4. Test CDSS Match with SYM-002 (Nasal Congestion) ---');
  const sym2 = symRes.find(s => s.code === 'SYM-002');
  const match2 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symptomIds: [sym2.id] }),
  }).then(r => r.json());
  console.log('CDSS match result count:', match2.matches?.length);
  console.log('Top match disease:', match2.matches?.[0]?.disease?.englishName);
  console.log('Medicines in match 2:', match2.matches?.[0]?.medicines?.map(m => m.nameEnglish || m.englishName));

  console.log('\n--- 5. Test CDSS Match with SYM-004 (Excessive Thirst -> Diabetes DIS-004, NO medicines) ---');
  const sym4 = symRes.find(s => s.code === 'SYM-004');
  const match4 = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symptomIds: [sym4.id] }),
  }).then(r => r.json());
  console.log('CDSS match result count:', match4.matches?.length);
  console.log('Disease:', match4.matches?.[0]?.disease?.englishName);
  console.log('Medicines in match 4 (array length):', match4.matches?.[0]?.medicines?.length);

  console.log('\n--- 6. Test CDSS Match with non-existent / empty symptoms ---');
  const matchEmpty = await fetch(`${API_BASE}/cdss/match`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ symptomIds: [] }),
  }).then(r => r.json());
  console.log('Empty symptoms response:', matchEmpty);
}

main().catch(console.error);
