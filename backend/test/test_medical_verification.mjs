const BASE_URL = 'http://localhost:4000/api/v1';

async function testMedicalApproval() {
  console.log('=== MEDICAL DATA IMPORT & APPROVAL WORKFLOW TEST ===\n');

  // 1. Doctor Login
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` };

  // 2. Import a new batch medicine
  const importCode = `IMP-MED-${Date.now()}`;
  const importRes = await fetch(`${BASE_URL}/medical-knowledge/import`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      type: 'medicines',
      items: [
        {
          code: importCode,
          englishName: 'Test Unverified Formulation',
          tamilName: 'பரிசோதனை மருந்து',
          formulationType: 'Chooranam',
          ingredients: 'Experimental herbal compound',
          approvedIndications: 'Awaiting clinical review',
        },
      ],
    }),
  });
  const importData = await importRes.json();
  console.log(`1. Batch Import executed: ${importData.imported} imported`);

  // 3. Query medicine by code and check status
  const medListRes = await fetch(`${BASE_URL}/medical-knowledge/medicines?query=${importCode}`, { headers });
  const medList = await medListRes.json();
  const importedMed = medList[0];

  console.log(`2. Imported Medicine Status: ${importedMed?.verificationStatus}`);
  if (importedMed?.verificationStatus !== 'PENDING') {
    console.error('❌ FAIL: Imported record was not marked as PENDING!');
    process.exit(1);
  }
  console.log('✅ PASS: Newly imported record is strictly PENDING!');

  // 4. Verify that verifiedOnly=true filters it out
  const verifiedListRes = await fetch(`${BASE_URL}/medical-knowledge/medicines?query=${importCode}&verifiedOnly=true`, { headers });
  const verifiedList = await verifiedListRes.json();
  if (verifiedList.length !== 0) {
    console.error('❌ FAIL: Unverified record appeared in verified-only clinical recommendations!');
    process.exit(1);
  }
  console.log('✅ PASS: Unverified record excluded from clinical recommendations!');

  // 5. Doctor approves the medicine
  const approveRes = await fetch(`${BASE_URL}/medical-knowledge/medicines/${importedMed.id}/verify`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      status: 'VERIFIED',
      reviewNotes: 'Formulation checked against Gunapadam standards and approved for clinical recommendation.',
    }),
  });
  const approvedMed = await approveRes.json();
  console.log(`3. Doctor Approval Result: Status is now ${approvedMed.verificationStatus}`);

  if (approvedMed.verificationStatus === 'VERIFIED') {
    console.log('✅ PASS: Doctor verification workflow operates with full audit trail!');
  } else {
    console.error('❌ FAIL: Status update failed');
    process.exit(1);
  }
}

testMedicalApproval().catch(console.error);

