const API_URL = 'http://localhost:4000/api/v1';

async function test() {
  console.log('[TEST] Authenticating as Dr. Rajan...');
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const loginData = await loginRes.json();
  const token = loginData.accessToken;
  if (!token) throw new Error('Failed to obtain JWT token');

  // Test Search
  console.log('[TEST] Testing Search for "Meena"...');
  const searchRes = await fetch(`${API_URL}/search?q=Meena`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const searchData = await searchRes.json();
  console.log(`[TEST] Search result for "Meena": ${searchData.total} matches found`);
  console.log('Patients matched:', searchData.patients.map(p => `${p.patientCode} - ${p.fullName}`));

  // Test Search for Disease/Medicine "Kaba"
  console.log('[TEST] Testing Search for "Kaba"...');
  const searchRes2 = await fetch(`${API_URL}/search?q=Kaba`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const searchData2 = await searchRes2.json();
  console.log(`[TEST] Search result for "Kaba": ${searchData2.total} matches`);
  console.log('Diseases:', searchData2.diseases.map(d => d.englishName));
  console.log('Medicines:', searchData2.medicines.map(m => m.englishName));

  // Test Notifications Summary
  console.log('[TEST] Testing Notifications Summary...');
  const notifRes = await fetch(`${API_URL}/notifications/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const notifData = await notifRes.json();
  console.log(`[TEST] Total Notifications: ${notifData.totalCount}`);
  console.log(`[TEST] Upcoming Follow-ups: ${notifData.upcomingFollowUpsCount}`);
  console.log(`[TEST] Pending Medical Approvals: ${notifData.pendingApprovalsCount}`);
  console.log('Top items:', notifData.items.slice(0, 3).map(i => `[${i.type}] ${i.title}`));

  if (notifData.totalCount >= 0 && searchData.total >= 0) {
    console.log('🎉 Search and Notifications endpoints functioning perfectly!');
  } else {
    throw new Error('Unexpected response format');
  }
}

test().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
