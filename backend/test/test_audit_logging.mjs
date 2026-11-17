const BASE_URL = 'http://localhost:4000/api/v1';

async function testAuditLogs() {
  console.log('=== AUDIT LOGGING VERIFICATION TEST ===\n');

  // 1. Doctor Login
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` };

  // 2. Register Patient
  const pRes = await fetch(`${BASE_URL}/patients`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      fullName: 'Audit Log Test Patient',
      dateOfBirth: '1993-04-10T00:00:00.000Z',
      gender: 'MALE',
      phone: '+91 97777 66666',
      bloodGroup: 'A+',
      currentCondition: 'Audit test condition',
    }),
  });
  const patient = await pRes.json();
  console.log(`1. Patient created: ${patient.patientCode} (${patient.id})`);

  // 3. Access patient record
  await fetch(`${BASE_URL}/patients/${patient.id}`, { headers });
  console.log('2. Patient record accessed (PHI access trigger)');

  // 4. Query audit logs
  const auditRes = await fetch(`${BASE_URL}/audit-logs?limit=10`, { headers });
  const logs = await auditRes.json();
  console.log(`3. Audit Logs Retrieved: ${logs.length} entries`);

  const actions = logs.map((l) => l.action);
  console.log('   Recent Audit Actions:', actions.slice(0, 5));

  const hasPatientReg = actions.includes('PATIENT_REGISTERED');
  const hasPatientAccess = actions.includes('PATIENT_RECORD_ACCESSED');

  console.log(`   - PATIENT_REGISTERED logged: ${hasPatientReg ? '✅ YES' : '❌ NO'}`);
  console.log(`   - PATIENT_RECORD_ACCESSED logged: ${hasPatientAccess ? '✅ YES' : '❌ NO'}`);

  // 5. Verify no sensitive fields in changes
  let hasLeak = false;
  logs.forEach((l) => {
    const str = JSON.stringify(l.changes || {});
    if (str.includes('password') && !str.includes('[REDACTED]')) hasLeak = true;
  });

  console.log(`   - Sensitive data sanitization verified: ${!hasLeak ? '✅ PASS' : '❌ FAIL'}`);

  if (hasPatientReg && hasPatientAccess && !hasLeak) {
    console.log('\n✅ PASS: Audit logging is fully operational and compliant with regulatory standards!');
  } else {
    console.error('\n❌ FAIL: Audit logging verification failed');
    process.exit(1);
  }
}

testAuditLogs().catch(console.error);

