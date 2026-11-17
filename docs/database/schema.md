# PostgreSQL Database Schema & Entities

The relational data model consists of 23 primary entities:

### 1. Tenancy & Access Control
- `clinics`: ID, name, registrationNumber, address, phone, email, createdAt, updatedAt
- `users`: ID, email, passwordHash, role (`DOCTOR`, `CLINIC_ADMIN`), clinicId, isActive
- `doctors`: ID, userId, fullName, qualification, registrationNumber, specialization, phone

### 2. Clinical Patients & Demographics
- `patients`: ID, clinicId, patientCode (e.g. `P-1045`), fullName, dob, gender, phone, email, address, bloodGroup, notes
- `patient_allergies`: ID, patientId, allergen, reaction, severity (`MILD`, `MODERATE`, `SEVERE`)
- `patient_medical_history`: ID, patientId, conditionName, diagnosisYear, notes, isCurrent

### 3. Siddha Medical Knowledge Base
- `diseases`: ID, code, englishName, tamilName, description, medicalNotes, verificationStatus (`PENDING`, `VERIFIED`, `ARCHIVED`), sourceReference
- `symptoms`: ID, code, englishName, tamilName, description, verificationStatus
- `symptom_synonyms`: ID, symptomId, synonym, language (`ENGLISH`, `TAMIL`, `COLLOQUIAL`)
- `disease_symptoms`: ID, diseaseId, symptomId, isCardinal, severityWeight
- `medicines`: ID, code, englishName, tamilName, formulationType (`CHOORANAM`, `KUDINEER`, `THAILAM`, `PARPAM`, `CHENDHOORAM`, `LEGIYAM`, `NEI`, etc.), ingredients, description, approvedIndications, verificationStatus, sourceReference
- `disease_medicines`: ID, diseaseId, medicineId, indicationNotes
- `medicine_instructions`: ID, medicineId, dosageForm, minDose, maxDose, unit, vehicle (`Anupanam`), intakeTime (`BEFORE_FOOD`, `AFTER_FOOD`, `WITH_FOOD`), durationNotes
- `medicine_precautions`: ID, medicineId, precautionType (`DIET_RESTRICTION_PATHIYAM`, `CONTRAINDICATION`, `WARNING`), description

### 4. Consultations & Clinical Encounters
- `consultations`: ID, clinicId, doctorId, patientId, consultationNumber, consultationDate, chiefComplaints, clinicalObservations, pulseDiagnosisNotes (`Naadi`), tongueExamination, vitalsJson, status (`IN_PROGRESS`, `COMPLETED`, `CANCELLED`)
- `consultation_notes`: ID, consultationId, noteType (`SUBJECTIVE`, `OBJECTIVE`, `ASSESSMENT`, `PLAN`), content
- `consultation_symptoms`: ID, consultationId, symptomId, severity (1-10), durationDays, notes
- `diagnoses`: ID, consultationId, diseaseId, diagnosisType (`PRIMARY`, `SECONDARY`, `DIFFERENTIAL`), clinicalNotes

### 5. Prescriptions & Therapeutics
- `prescriptions`: ID, consultationId, patientId, doctorId, prescriptionNumber, issuedAt, status (`DRAFT`, `APPROVED`, `DISPENSED`), doctorNotes, generalDietAdvice
- `prescription_items`: ID, prescriptionId, medicineId, dosage, frequency, daysCount, vehicle (`Anupanam`), intakeTime, instructions

### 6. Follow-ups & Reviews
- `follow_ups`: ID, consultationId, patientId, doctorId, scheduledDate, status (`SCHEDULED`, `COMPLETED`, `MISSED`, `CANCELLED`), priority (`NORMAL`, `HIGH`), reason
- `treatment_reviews`: ID, followUpId, patientConditionStatus (`IMPROVED`, `UNCHANGED`, `DETERIORATED`), recoveryPercentage, doctorReviewNotes

### 7. Governance & Audit
- `audit_logs`: ID, userId, clinicId, action, entityType, entityId, changesJson, ipAddress, userAgent, createdAt

