const API_BASE = 'http://localhost:4000/api/v1';

async function main() {
  console.log('--- 1. Authenticate ---');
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

  console.log('--- 2. Get a Patient ---');
  const patientsRes = await fetch(`${API_BASE}/patients?limit=1`, { headers }).then(r => r.json());
  const patient = patientsRes.data[0];
  console.log(`Using patient: ${patient.fullName} (${patient.id})`);

  console.log('--- 3. Get Symptoms ---');
  const symptoms = await fetch(`${API_BASE}/medical-knowledge/symptoms`, { headers }).then(r => r.json());
  const symJoint = symptoms.find(s => s.code === 'SYM-001'); // Joint pain
  const symNasal = symptoms.find(s => s.code === 'SYM-002'); // Nasal block

  console.log('--- 4. Create Consultation with duplicate symptom to test deduplication ---');
  const createPayload = {
    patientId: patient.id,
    chiefComplaints: 'Chronic knee joint pain radiating to ankles, aggravated in cold weather.',
    clinicalObservations: 'Mild crepitus in bilateral knee joints. No signs of acute erythema.',
    provisionalDisease: 'Joint Pain (Vatha Type)',
    naadiNotes: 'Vatham dominant with mild Pitha accompaniment.',
    tongueExamination: 'Clean with slight dryness at the edges.',
    vitals: { bp: '124/82 mmHg', pulse: '74 bpm', weight: '68 kg' },
    symptoms: [
      { symptomId: symJoint.id, isAbsent: false, severity: 7, durationDays: 21 },
      { symptomId: symJoint.id, isAbsent: false, severity: 7, durationDays: 21 }, // Intentional duplicate to test deduplication!
      { symptomId: symNasal.id, isAbsent: true, severity: 1, durationDays: 0 },   // Ruled out nasal blockage
      { customSymptomName: 'Morning finger joint stiffness', isAbsent: false, severity: 5, durationDays: 14 }
    ],
    diagnosis: {
      diseaseId: 'dis-joint-pain-vatha-001', // will be looked up or we use actual disease
    },
    prescription: {
      doctorNotes: 'Take Amukkara Chooranam with warm milk. Apply Pinda Thailam externally.',
      dietAdvice: 'Avoid fermented foods, cold drinks, and night-shade vegetables.',
      items: [
        {
          medicineId: 'med-amukkara-001',
          dosage: '2 grams',
          frequency: '1 - 0 - 1 (Twice daily)',
          daysCount: 15,
          vehicle: 'Warm milk with palm candy',
          intakeTiming: 'AFTER_FOOD',
          instructions: 'Take 30 mins after food.'
        }
      ]
    },
    followUp: {
      scheduledDate: new Date(Date.now() + 14 * 86400000).toISOString(),
      reason: 'Review joint mobility and pain reduction'
    }
  };

  // Lookup actual disease and medicine IDs
  const diseases = await fetch(`${API_BASE}/medical-knowledge/diseases`, { headers }).then(r => r.json());
  const dJoint = diseases.find(d => d.code === 'DIS-001');
  createPayload.diagnosis.diseaseId = dJoint.id;

  const medicines = await fetch(`${API_BASE}/medicines?query=Amukkara`, { headers }).then(r => r.json());
  const medAmukkara = medicines.data[0];
  createPayload.prescription.items[0].medicineId = medAmukkara.id;

  console.log('Sending consultation creation request...');
  const createRes = await fetch(`${API_BASE}/consultations`, {
    method: 'POST',
    headers,
    body: JSON.stringify(createPayload)
  }).then(r => r.json());

  if (createRes.statusCode && createRes.statusCode >= 400) {
    throw new Error('Consultation creation failed: ' + JSON.stringify(createRes));
  }

  console.log(`✓ Consultation created successfully! Number: ${createRes.consultationNumber}, ID: ${createRes.id}`);
  console.log(`  Symptoms stored: ${createRes.symptoms.length}`);

  console.log('--- 5. Fetch Clinical Intelligence Snapshot ---');
  const intelRes = await fetch(`${API_BASE}/consultations/${createRes.id}/intelligence`, { headers }).then(r => r.json());
  console.log(`✓ Intelligence snapshot loaded!`);
  console.log(`  Snapshot ID: ${intelRes.snapshot.snapshotId}`);
  console.log(`  Algorithm: ${intelRes.snapshot.algorithmVersion}`);
  console.log(`  Matches count: ${intelRes.snapshot.matches.length}`);
  const topMatch = intelRes.snapshot.matches[0];
  console.log(`  Top Match: ${topMatch.nameEnglish} (${topMatch.coverageScore}% Database Coverage)`);
  console.log(`  Top Match Rationale: ${topMatch.explanation}`);
  console.log(`  Top Match Verified Medicines: ${topMatch.medicines.length}`);

  console.log('--- 6. Test Frontend Route Rendering ---');
  const frontendUrl = `http://localhost:3000/consultations/${createRes.id}/intelligence`;
  const feRes = await fetch(frontendUrl);
  console.log(`✓ Frontend intelligence page status: ${feRes.status} for URL: ${frontendUrl}`);
}

main().catch(console.error);

