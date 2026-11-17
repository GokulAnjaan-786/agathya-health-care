import { PrismaClient } from '@prisma/client';

const BASE_URL = 'http://localhost:4000/api/v1';

async function testConcurrency() {
  console.log('=== CONCURRENT PATIENT REGISTRATION STRESS TEST ===\n');

  // 1. Authenticate doctor
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` };

  // 2. Launch 10 simultaneous requests
  const concurrentCount = 10;
  console.log(`Firing ${concurrentCount} simultaneous registration requests...`);

  const promises = Array.from({ length: concurrentCount }).map((_, i) => {
    return fetch(`${BASE_URL}/patients`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: `Concurrent Patient ${i + 1}`,
        dateOfBirth: '1995-03-21T00:00:00.000Z',
        gender: i % 2 === 0 ? 'MALE' : 'FEMALE',
        phone: `+91 98000 ${10000 + i}`,
        bloodGroup: 'O+',
        currentCondition: 'Stress testing sequence',
      }),
    }).then(async (res) => {
      const data = await res.json();
      return { status: res.status, code: data.patientCode, id: data.id };
    });
  });

  const results = await Promise.all(promises);

  console.log('Registration results:');
  const codes = [];
  let allSuccess = true;

  results.forEach((r, idx) => {
    console.log(`  [Request ${idx + 1}] Status: ${r.status} -> Code: ${r.code}`);
    if (r.status !== 201) allSuccess = false;
    codes.push(r.code);
  });

  // 3. Verify no duplicates
  const uniqueCodes = new Set(codes);
  const duplicates = codes.length - uniqueCodes.size;

  console.log(`\nResults Summary:`);
  console.log(`  - Total Created: ${results.filter(r => r.status === 201).length}/${concurrentCount}`);
  console.log(`  - Unique Codes: ${uniqueCodes.size}/${concurrentCount}`);
  console.log(`  - Duplicate Collisions: ${duplicates}`);

  if (allSuccess && duplicates === 0) {
    console.log('\n✅ PASS: Concurrency-safe atomic sequence verified with zero collisions!');
  } else {
    console.error('\n❌ FAIL: Collisions or failures detected!');
    process.exit(1);
  }
}

testConcurrency().catch(console.error);

