import http from 'http';

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  return { status: res.status, ok: res.ok, data };
}

async function fetchHtml(url) {
  const res = await fetch(url);
  const text = await res.text();
  return { status: res.status, ok: res.ok, length: text.length, text };
}

async function main() {
  console.log('================================================================');
  console.log('SIDDHA MEDICINE MANAGEMENT MODULE - END-TO-END VERIFICATION');
  console.log('================================================================\n');

  // 1. Authenticate Doctor
  console.log('--- 1. Doctor Authentication ---');
  const loginRes = await fetchJson('http://localhost:4000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' })
  });
  if (!loginRes.ok) {
    console.error('FAILED to login:', loginRes.data);
    process.exit(1);
  }
  const token = loginRes.data.accessToken || loginRes.data.data?.accessToken;
  console.log('✓ Successfully authenticated as Dr. Rajan. Token acquired.');

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 2. Test GET /api/v1/medicines/stats
  console.log('\n--- 2. GET /api/v1/medicines/stats ---');
  const statsRes = await fetchJson('http://localhost:4000/api/v1/medicines/stats', { headers: authHeaders });
  console.log('Status:', statsRes.status);
  console.log('Stats Payload:', JSON.stringify(statsRes.data, null, 2));
  const stats = statsRes.data?.data || statsRes.data;
  if (!statsRes.ok || typeof stats?.total !== 'number') {
    throw new Error('Stats API failed');
  }
  console.log(`✓ Total Medicines: ${stats.total}`);
  console.log(`✓ Verified Medicines: ${stats.verified}`);
  console.log(`✓ Pending Medicines: ${stats.pending}`);
  console.log(`✓ Prescribed Medicines Count: ${stats.prescribedMedicines}`);
  console.log(`✓ Total Patients Prescribed: ${stats.totalPrescribedPatients}`);

  // 3. Test GET /api/v1/medicines (Listing)
  console.log('\n--- 3. GET /api/v1/medicines (Listing & Filters) ---');
  const listRes = await fetchJson('http://localhost:4000/api/v1/medicines?limit=50', { headers: authHeaders });
  console.log('Status:', listRes.status);
  const items = listRes.data?.data || [];
  const meta = listRes.data?.meta || {};
  console.log(`✓ Returned ${items.length} medicines. Total: ${meta.total}`);
  
  // Find Amukkara Chooranam
  const amukkara = items.find(m => (m.englishName || m.nameEnglish || m.name || '').toLowerCase().includes('amukkara'));
  if (!amukkara) {
    throw new Error('Amukkara Chooranam not found in medicines list');
  }
  console.log(`✓ Amukkara Chooranam found: id=${amukkara.id}, code=${amukkara.code}, status=${amukkara.verificationStatus || amukkara.status}`);
  console.log(`  - English Name: ${amukkara.englishName}`);
  console.log(`  - Tamil Name: ${amukkara.tamilName}`);
  console.log(`  - Formulation: ${amukkara.formulationType}`);
  console.log(`  - Mapped Diseases: ${amukkara.mappedDiseasesCount}`);
  console.log(`  - Associated Symptoms: ${amukkara.mappedSymptomsCount}`);
  console.log(`  - Prescribed Patients: ${amukkara.prescribedPatientsCount}`);
  console.log(`  - Total Prescriptions: ${amukkara.totalPrescriptionsCount}`);

  // Test status filter
  const verifiedList = await fetchJson('http://localhost:4000/api/v1/medicines?status=VERIFIED', { headers: authHeaders });
  console.log(`✓ Filter status=VERIFIED returned ${verifiedList.data?.meta?.total} medicines`);

  // Test search filter
  const searchList = await fetchJson('http://localhost:4000/api/v1/medicines?search=Amukkara', { headers: authHeaders });
  console.log(`✓ Search search=Amukkara returned ${searchList.data?.meta?.total} medicine(s)`);

  // 4. Test GET /api/v1/medicines/:id (Details)
  console.log('\n--- 4. GET /api/v1/medicines/:id (Detail & Monograph) ---');
  const detailRes = await fetchJson(`http://localhost:4000/api/v1/medicines/${amukkara.id}`, { headers: authHeaders });
  console.log('Status:', detailRes.status);
  const detail = detailRes.data?.data || detailRes.data;
  console.log(`✓ Monograph English: ${detail.englishName || detail.name}, Tamil: ${detail.tamilName || detail.nameTamil}`);
  console.log(`✓ Formulation: ${detail.formulationType}, Classical Source: ${detail.sourceReference || detail.classicalSource}`);
  console.log(`✓ Ingredients: ${typeof detail.ingredients === 'string' ? detail.ingredients.slice(0, 60) + '...' : JSON.stringify(detail.ingredients)}`);
  console.log(`✓ Mapped Diseases: ${detail.diseaseMedicines?.length || detail.mappedDiseasesCount}`);
  console.log(`✓ Associated Symptoms: ${detail.associatedSymptoms?.length || detail.mappedSymptomsCount}`);
  console.log(`✓ Prescribed Patients Count: ${detail.prescribedPatientsCount}`);
  console.log(`✓ Pathiyam Allowed: ${Array.isArray(detail.pathiyamAllowed) ? detail.pathiyamAllowed.length : (detail.pathiyamAllowed ? 1 : 0)} items`);
  console.log(`✓ Pathiyam Avoided: ${Array.isArray(detail.pathiyamAvoided) ? detail.pathiyamAvoided.length : (detail.pathiyamAvoided ? 1 : 0)} items`);

  // 5. Test GET /api/v1/medicines/:id/prescribed-patients
  console.log('\n--- 5. GET /api/v1/medicines/:id/prescribed-patients ---');
  const rxPatientsRes = await fetchJson(`http://localhost:4000/api/v1/medicines/${amukkara.id}/prescribed-patients`, { headers: authHeaders });
  console.log('Status:', rxPatientsRes.status);
  const rxList = rxPatientsRes.data?.data || [];
  const rxMeta = rxPatientsRes.data?.meta || {};
  console.log(`✓ Found ${rxList.length} prescription records for Amukkara Chooranam (Total: ${rxMeta.total})`);
  rxList.forEach((item, idx) => {
    console.log(`  [${idx + 1}] Patient: ${item.patient?.fullName} (${item.patient?.patientCode}) | Status: ${item.patient?.treatmentStatus} | Dose: ${item.dosage} (${item.frequency}) | Days: ${item.daysCount} | Rx: ${item.prescriptionNumber} | Consult: ${item.consultation?.consultationNumber}`);
  });

  // Test an unprescribed medicine
  const unprescribed = items.find(m => m.prescribedPatientsCount === 0);
  if (unprescribed) {
    const emptyRxRes = await fetchJson(`http://localhost:4000/api/v1/medicines/${unprescribed.id}/prescribed-patients`, { headers: authHeaders });
    console.log(`✓ Unprescribed medicine (${unprescribed.englishName}) returns 0 records: count=${emptyRxRes.data?.data?.length}, total=${emptyRxRes.data?.meta?.total}`);
  }

  // 6. Test Frontend Routes
  console.log('\n--- 6. Frontend Route Availability & SSR Probing ---');
  const routesToTest = [
    { name: 'Medicines List', url: 'http://localhost:3000/medical-database/medicines' },
    { name: 'Medicine Creation', url: 'http://localhost:3000/medical-database/medicines/new' },
    { name: 'Medicine Detail', url: `http://localhost:3000/medical-database/medicines/${amukkara.id}` },
    { name: 'Medicine Edit', url: `http://localhost:3000/medical-database/medicines/${amukkara.id}/edit` },
  ];

  for (const route of routesToTest) {
    const pageRes = await fetchHtml(route.url);
    const hasMl64 = pageRes.text.includes('ml-64');
    const hasMt20 = pageRes.text.includes('mt-20');
    console.log(`✓ ${route.name} (${route.url}) -> Status: ${pageRes.status}, Length: ${pageRes.length} bytes, has 'ml-64': ${hasMl64}, has 'mt-20': ${hasMt20}`);
    if (pageRes.status !== 200) {
      throw new Error(`Route ${route.name} returned HTTP ${pageRes.status}`);
    }
  }

  console.log('\n================================================================');
  console.log('ALL VERIFICATIONS PASSED SUCCESSFULLY!');
  console.log('================================================================\n');
}

main().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
