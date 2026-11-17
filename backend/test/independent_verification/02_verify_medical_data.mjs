const BASE_URL = 'http://localhost:4000/api/v1';

async function runTest() {
  console.log('===============================================================');
  console.log('TEST 2: MEDICAL DATA VERIFICATION & CLINICAL SAFETY');
  console.log('===============================================================\n');

  // 1. Authenticate Doctor
  console.log('[2.1] Authenticating doctor...');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };

  // 2. Batch Import New Records
  console.log('[2.2] Testing Medical Knowledge Import default verificationStatus...');
  const testMedCode = `M-TEST-${Date.now()}`;
  const importRes = await fetch(`${BASE_URL}/medical-knowledge/import`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      type: 'medicines',
      items: [
        {
          code: testMedCode,
          englishName: 'Test Unverified Medicine',
          tamilName: 'பரிசோதனை மருந்து',
          formulationType: 'Chooranam',
          ingredients: 'Herbal compound',
          description: 'Awaiting clinical verification',
          approvedIndications: 'Indication test',
        },
      ],
    }),
  });
  const importData = await importRes.json();
  console.log('Import API response:', importData);

  // 3. Query medicine directly to verify status is PENDING
  const medsRes = await fetch(`${BASE_URL}/medical-knowledge/medicines?query=${testMedCode}`, {
    headers: authHeaders,
  });
  const medsList = await medsRes.json();
  const importedMed = medsList.find((m) => m.code === testMedCode);

  if (!importedMed) {
    throw new Error(`Imported medicine with code ${testMedCode} not found in database!`);
  }
  console.log(`Imported medicine '${importedMed.englishName}' status: ${importedMed.verificationStatus}`);
  if (importedMed.verificationStatus !== 'PENDING') {
    throw new Error(`VIOLATION: Imported record status is '${importedMed.verificationStatus}', expected 'PENDING'!`);
  }
  console.log('✅ PASS: Imported medical record defaults strictly to PENDING (no auto-approval).');

  // 4. Test Unauthenticated & Unauthorized Approval Attempts
  console.log('\n[2.3] Testing Authorization boundaries for verification approval...');
  const unauthRes = await fetch(`${BASE_URL}/medical-knowledge/medicines/${importedMed.id}/verify`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes: 'Unauthenticated approval attempt' }),
  });
  console.log(`Unauthenticated PATCH status: ${unauthRes.status}`);
  if (unauthRes.status !== 401) {
    throw new Error(`SECURITY VULNERABILITY: Unauthenticated user got HTTP ${unauthRes.status}, expected 401!`);
  }

  const badTokenRes = await fetch(`${BASE_URL}/medical-knowledge/medicines/${importedMed.id}/verify`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid.fake.token' },
    body: JSON.stringify({ notes: 'Fake token approval attempt' }),
  });
  console.log(`Forged Token PATCH status: ${badTokenRes.status}`);
  if (badTokenRes.status !== 401) {
    throw new Error(`SECURITY VULNERABILITY: Invalid token got HTTP ${badTokenRes.status}, expected 401!`);
  }
  console.log('✅ PASS: Approval endpoints strictly reject unauthenticated and forged requests with 401.');

  // 5. Test Clinical Recommendation Exclusion (verifiedOnly=true)
  console.log('\n[2.4] Testing Clinical Filter: Exclusion of unverified records from consultations...');
  const verifiedOnlyRes = await fetch(`${BASE_URL}/medical-knowledge/medicines?verifiedOnly=true&query=${testMedCode}`, {
    headers: authHeaders,
  });
  const verifiedOnlyList = await verifiedOnlyRes.json();
  const isFoundInVerified = verifiedOnlyList.some((m) => m.code === testMedCode);
  console.log(`Is unverified medicine present in verified-only clinical list? ${isFoundInVerified ? 'YES' : 'NO'}`);
  if (isFoundInVerified) {
    throw new Error('CLINICAL SAFETY VIOLATION: Unverified medicine was returned in verifiedOnly query!');
  }
  console.log('✅ PASS: Unverified medical records are strictly excluded from clinical prescription selectors.');

  // 6. Authorized Doctor Approval Workflow
  console.log('\n[2.5] Executing Authorized Doctor Approval Workflow...');
  const approveRes = await fetch(`${BASE_URL}/medical-knowledge/medicines/${importedMed.id}/verify`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({
      status: 'VERIFIED',
      reviewNotes: 'Verified and cross-referenced with Agathiyar Gunavagadam',
    }),
  });
  console.log(`Authorized Doctor Approval status: ${approveRes.status}`);
  const approvedData = await approveRes.json();
  console.log('Approved medicine response status:', approvedData.verificationStatus);
  if (approvedData.verificationStatus !== 'VERIFIED') {
    throw new Error(`Expected status 'VERIFIED', got '${approvedData.verificationStatus}'`);
  }
  console.log('✅ PASS: Doctor verification successfully promotes record to VERIFIED.');

  // 7. Verify it now appears in verified-only list
  const postApproveRes = await fetch(`${BASE_URL}/medical-knowledge/medicines?verifiedOnly=true&query=${testMedCode}`, {
    headers: authHeaders,
  });
  const postApproveList = await postApproveRes.json();
  const isNowPresent = postApproveList.some((m) => m.code === testMedCode);
  console.log(`Is now present in verified clinical list? ${isNowPresent ? 'YES' : 'NO'}`);
  if (!isNowPresent) {
    throw new Error('Record failed to appear in verified list after doctor verification!');
  }
  console.log('✅ PASS: Verified medicine is now available for clinical prescription.');

  // 8. Cleanup test record to preserve production DB integrity
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  await prisma.medicine.delete({ where: { id: importedMed.id } });
  await prisma.$disconnect();
  console.log('[2.6] Cleaned up temporary verification test record.');

  console.log('\n===============================================================');
  console.log('SUMMARY: Checklist Item 2 (Medical Data Verification) 100% VERIFIED');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('FATAL ERROR in Test 2:', err);
  process.exit(1);
});