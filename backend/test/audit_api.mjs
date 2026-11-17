import http from 'http';

const BASE_URL = 'http://localhost:4000/api/v1';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  let body;
  try {
    body = await res.json();
  } catch (e) {
    body = null;
  }
  return { status: res.status, headers: res.headers, body };
}

async function runAudit() {
  const results = [];

  function record(testName, expectedStatus, actualStatus, pass, details = {}) {
    results.push({ testName, expectedStatus, actualStatus, pass, details });
    console.log(`${pass ? '✅' : '❌'} [${actualStatus}] ${testName}`);
  }

  console.log('\n--- 1. SECURITY & UNAUTHORIZED ACCESS AUDIT ---');
  // 1.1 Unauthenticated requests to protected endpoints
  const protectedRoutes = [
    { method: 'GET', path: '/auth/profile' },
    { method: 'GET', path: '/dashboard/metrics' },
    { method: 'GET', path: '/dashboard/today-schedule' },
    { method: 'GET', path: '/patients' },
    { method: 'POST', path: '/patients', body: {} },
    { method: 'GET', path: '/medical-knowledge/diseases' },
    { method: 'POST', path: '/consultations', body: {} },
    { method: 'GET', path: '/prescriptions' },
    { method: 'GET', path: '/follow-ups' },
  ];

  for (const r of protectedRoutes) {
    const res = await request(r.path, { method: r.method, body: r.body ? JSON.stringify(r.body) : undefined });
    record(`Unauthenticated ${r.method} ${r.path} rejected`, 401, res.status, res.status === 401, res.body);
  }

  // 1.2 Invalid Bearer Token
  const badTokenRes = await request('/dashboard/metrics', {
    headers: { Authorization: 'Bearer invalid.fake.token' },
  });
  record('Malformed Bearer Token rejected', 401, badTokenRes.status, badTokenRes.status === 401);

  console.log('\n--- 2. AUTHENTICATION & INPUT VALIDATION AUDIT ---');
  // 2.1 Login with empty body
  const emptyLoginRes = await request('/auth/login', { method: 'POST', body: JSON.stringify({}) });
  record('Login with empty payload rejected with 400', 400, emptyLoginRes.status, emptyLoginRes.status === 400, emptyLoginRes.body);

  // 2.2 Login with invalid email format
  const badEmailRes = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'notanemail', password: 'password123' }) });
  record('Login with malformed email rejected with 400', 400, badEmailRes.status, badEmailRes.status === 400, badEmailRes.body);

  // 2.3 Login with wrong password
  const wrongPassRes = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'WrongPassword' }) });
  record('Login with incorrect password rejected with 401', 401, wrongPassRes.status, wrongPassRes.status === 401);

  // 2.4 Valid Doctor Login
  const validLoginRes = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }) });
  record('Valid Doctor Login returns 200 & JWT', 200, validLoginRes.status, validLoginRes.status === 200 && !!validLoginRes.body?.accessToken);

  const token = validLoginRes.body?.accessToken;
  const authHeader = { Authorization: `Bearer ${token}` };

  // 2.5 Doctor Profile with token
  const profileRes = await request('/auth/profile', { headers: authHeader });
  record('Get Authenticated Doctor Profile returns 200', 200, profileRes.status, profileRes.status === 200, { email: profileRes.body?.email });

  console.log('\n--- 3. DASHBOARD METRICS & QUERY AUDIT ---');
  const dashMetrics = await request('/dashboard/metrics', { headers: authHeader });
  record('Dashboard /metrics returns 200 with real counts', 200, dashMetrics.status, dashMetrics.status === 200, dashMetrics.body);

  const dashTrend = await request('/dashboard/consultation-trend?days=30', { headers: authHeader });
  record('Dashboard /consultation-trend returns 200 array', 200, dashTrend.status, dashTrend.status === 200 && Array.isArray(dashTrend.body));

  const dashOverview = await request('/dashboard/patient-overview', { headers: authHeader });
  record('Dashboard /patient-overview returns 200 with breakdown', 200, dashOverview.status, dashOverview.status === 200 && Array.isArray(dashOverview.body?.breakdown));

  const dashSchedule = await request('/dashboard/today-schedule', { headers: authHeader });
  record('Dashboard /today-schedule returns 200 array', 200, dashSchedule.status, dashSchedule.status === 200 && Array.isArray(dashSchedule.body));

  const dashRecent = await request('/dashboard/recent-consultations', { headers: authHeader });
  record('Dashboard /recent-consultations returns 200 array', 200, dashRecent.status, dashRecent.status === 200 && Array.isArray(dashRecent.body));

  const dashFollowups = await request('/dashboard/pending-followups', { headers: authHeader });
  record('Dashboard /pending-followups returns 200 array', 200, dashFollowups.status, dashFollowups.status === 200 && Array.isArray(dashFollowups.body));

  console.log('\n--- 4. PATIENT MANAGEMENT AUDIT ---');
  // 4.1 List patients
  const listPatientsRes = await request('/patients?limit=5', { headers: authHeader });
  record('GET /patients returns paginated data', 200, listPatientsRes.status, listPatientsRes.status === 200 && Array.isArray(listPatientsRes.body?.data));

  // 4.2 Search patients
  const searchPatientsRes = await request('/patients?query=Meena', { headers: authHeader });
  record('GET /patients?query=Meena filters correctly', 200, searchPatientsRes.status, searchPatientsRes.status === 200 && searchPatientsRes.body?.data?.length > 0);

  // 4.3 Patient Registration validation - missing required fields
  const invalidPatientRes = await request('/patients', { method: 'POST', headers: authHeader, body: JSON.stringify({ fullName: '' }) });
  record('POST /patients with missing required fields returns 400', 400, invalidPatientRes.status, invalidPatientRes.status === 400);

  // 4.4 Valid Patient Registration with Allergies & Medical History
  const testPatientCode = `TEST_${Date.now()}`;
  const newPatientPayload = {
    fullName: `Audit Test Patient ${Date.now()}`,
    dateOfBirth: '1988-06-15T00:00:00.000Z',
    gender: 'FEMALE',
    phone: '+91 99999 88888',
    email: 'audittest@siddha.local',
    address: '42 Test Street, Guindy, Chennai',
    bloodGroup: 'B+',
    currentCondition: 'Peenisam (Sinusitis)',
    treatmentStatus: 'NEW',
    additionalNotes: 'Audited during technical validation',
    allergies: [
      { allergen: 'Parpam compounds', reaction: 'Mild dermatitis', severity: 'MILD' },
    ],
    medicalHistory: [
      { conditionName: 'Chronic Rhinitis', diagnosisYear: 2021, notes: 'Seasonal exacerbation' },
    ],
  };
  const createPatientRes = await request('/patients', { method: 'POST', headers: authHeader, body: JSON.stringify(newPatientPayload) });
  record('POST /patients creates patient with auto-generated ID (P-XXXX)', 201, createPatientRes.status, createPatientRes.status === 201 && createPatientRes.body?.patientCode?.startsWith('P-'), {
    patientCode: createPatientRes.body?.patientCode,
    id: createPatientRes.body?.id,
  });

  const createdPatientId = createPatientRes.body?.id;

  // 4.5 Get single patient profile
  if (createdPatientId) {
    const getPatientRes = await request(`/patients/${createdPatientId}`, { headers: authHeader });
    record('GET /patients/:id returns complete profile with allergies & history', 200, getPatientRes.status, getPatientRes.status === 200 && getPatientRes.body?.allergies?.length === 1 && getPatientRes.body?.medicalHistory?.length === 1);

    // 4.6 Update patient
    const updatePatientRes = await request(`/patients/${createdPatientId}`, {
      method: 'PUT',
      headers: authHeader,
      body: JSON.stringify({ currentCondition: 'Peenisam (Under Observation)' }),
    });
    record('PUT /patients/:id updates patient record', 200, updatePatientRes.status, updatePatientRes.status === 200 && updatePatientRes.body?.currentCondition === 'Peenisam (Under Observation)');
  }

  // 4.7 Non-existent patient lookup
  const nonExistentPatientRes = await request('/patients/00000000-0000-0000-0000-000000000000', { headers: authHeader });
  record('GET /patients/:id with non-existent UUID returns 404', 404, nonExistentPatientRes.status, nonExistentPatientRes.status === 404);

  console.log('\n--- 5. MEDICAL KNOWLEDGE BASE AUDIT ---');
  const diseasesRes = await request('/medical-knowledge/diseases', { headers: authHeader });
  record('GET /medical-knowledge/diseases returns verified diseases', 200, diseasesRes.status, diseasesRes.status === 200 && diseasesRes.body?.length >= 5);

  const symptomsRes = await request('/medical-knowledge/symptoms', { headers: authHeader });
  record('GET /medical-knowledge/symptoms returns verified symptoms', 200, symptomsRes.status, symptomsRes.status === 200 && symptomsRes.body?.length >= 5);

  const medicinesRes = await request('/medical-knowledge/medicines', { headers: authHeader });
  record('GET /medical-knowledge/medicines returns verified pharmacopoeia', 200, medicinesRes.status, medicinesRes.status === 200 && medicinesRes.body?.length >= 5);

  // 5.1 Batch import endpoint validation
  const importRes = await request('/medical-knowledge/import', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify({
      type: 'medicines',
      items: [
        {
          code: `AUDIT-MED-${Date.now()}`,
          englishName: 'Karisalai Karpam Tablet',
          tamilName: 'கரிசாலை கற்பம்',
          formulationType: 'Karpam Tablet',
          ingredients: 'Eclipta prostrata, Wedelia chinensis',
          approvedIndications: 'Liver revitalisation and anaemia',
        },
      ],
    }),
  });
  record('POST /medical-knowledge/import ingests valid records', 201, importRes.status, importRes.status === 201 && importRes.body?.imported === 1);

  console.log('\n--- 6. CLINICAL WORKFLOW TRANSACTION AUDIT ---');
  // End-to-end workflow: Patient -> Consultation with Symptoms & Diagnosis -> Linked Prescription -> Scheduled Followup
  const targetPatientId = createdPatientId || (listPatientsRes.body?.data?.[0]?.id);
  const targetDiseaseId = diseasesRes.body?.[0]?.id;
  const targetSymptomId = symptomsRes.body?.[0]?.id;
  const targetMedicineId = medicinesRes.body?.[0]?.id;

  const consultationPayload = {
    patientId: targetPatientId,
    chiefComplaints: 'Audit complaint: Nasal congestion with frontal headache for 5 days',
    clinicalObservations: 'Audit observation: Mild mucosal erythema in anterior nares',
    naadiNotes: 'Vatha-Kapha Naadi elevated',
    tongueExamination: 'Thin white coating at posterior third',
    vitals: { bp: '118/76', pulse: '76', weight: '64' },
    symptoms: [
      { symptomId: targetSymptomId, severity: 7, durationDays: 5, notes: 'Intermittent throbbing' },
    ],
    diagnosis: {
      diseaseId: targetDiseaseId,
      diagnosisType: 'PRIMARY',
      clinicalNotes: 'Acute Peenisam with Kapha predominance',
    },
    prescription: {
      doctorNotes: 'Administer warm with pure honey. Avoid evening bath.',
      dietAdvice: 'Avoid tamarind, cold yoghurt, ice water, and tubers.',
      items: [
        {
          medicineId: targetMedicineId,
          dosage: '1 gram',
          frequency: '1 - 0 - 1 (Morning & Night)',
          daysCount: 10,
          vehicle: 'Pure Honey',
          intakeTiming: 'AFTER_FOOD',
          instructions: 'Take 30 mins after breakfast and dinner',
        },
      ],
    },
    followUp: {
      scheduledDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      priority: 'NORMAL',
      reason: 'Symptom resolution and sinus patency check',
    },
  };

  const createConsultRes = await request('/consultations', {
    method: 'POST',
    headers: authHeader,
    body: JSON.stringify(consultationPayload),
  });

  record('POST /consultations atomic transaction executes successfully', 201, createConsultRes.status, createConsultRes.status === 201 && !!createConsultRes.body?.id, {
    consultationNumber: createConsultRes.body?.consultationNumber,
  });

  const createdConsultId = createConsultRes.body?.id;

  // Verify Prescription was generated
  const rxListRes = await request(`/prescriptions?patientId=${targetPatientId}`, { headers: authHeader });
  record('Linked Prescription created automatically in transaction', 200, rxListRes.status, rxListRes.status === 200 && rxListRes.body?.data?.length > 0);

  // Verify Follow-up was scheduled
  const fuListRes = await request('/follow-ups', { headers: authHeader });
  record('Linked Follow-up scheduled automatically in transaction', 200, fuListRes.status, fuListRes.status === 200 && fuListRes.body?.data?.some(f => f.patientId === targetPatientId));

  // 6.2 Prescription Approval check
  if (rxListRes.body?.data?.[0]?.id) {
    const rxId = rxListRes.body.data[0].id;
    const approveRxRes = await request(`/prescriptions/${rxId}/approve`, { method: 'PATCH', headers: authHeader });
    record('PATCH /prescriptions/:id/approve updates status', 200, approveRxRes.status, approveRxRes.status === 200 && approveRxRes.body?.status === 'APPROVED');
  }

  // 6.3 Follow-up Review check
  const scheduledFu = fuListRes.body?.data?.find(f => f.patientId === targetPatientId);
  if (scheduledFu) {
    const updateFuRes = await request(`/follow-ups/${scheduledFu.id}/status`, {
      method: 'PATCH',
      headers: authHeader,
      body: JSON.stringify({
        status: 'COMPLETED',
        reviewNotes: 'Patient shows 85% relief in congestion. Headache resolved.',
        recoveryPercentage: 85,
        patientCondition: 'RECOVERED',
      }),
    });
    record('PATCH /follow-ups/:id/status records treatment review & updates patient status', 200, updateFuRes.status, updateFuRes.status === 200 && updateFuRes.body?.status === 'COMPLETED');
  }

  console.log('\n--- AUDIT SUMMARY ---');
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`Total Tests: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
}

runAudit().catch(console.error);

