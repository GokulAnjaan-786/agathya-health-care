# REST API Specifications

Base URL: `http://localhost:4000/api/v1`

## 1. Authentication (`/auth`)
- `POST /auth/login` - Authenticate doctor credentials and receive JWT access token.
- `GET /auth/profile` - Retrieve authenticated doctor and clinic session details.
- `POST /auth/logout` - Invalidate session.

## 2. Dashboard (`/dashboard`)
- `GET /dashboard/metrics` - Aggregated KPIs: Total Patients, Today's Consultations, Verified Diseases, Verified Medicines.
- `GET /dashboard/consultation-trend?days=30` - Chronological consultation count for Area Chart.
- `GET /dashboard/patient-overview` - Proportional distribution (Under Treatment, Follow-up, Recovered, New).
- `GET /dashboard/today-schedule` - Ordered schedule of today's patient appointments.
- `GET /dashboard/recent-consultations?limit=5` - Latest consultations with diagnosis and status tags.
- `GET /dashboard/pending-followups?limit=5` - Actionable upcoming or overdue patient follow-up alerts.

## 3. Patient Management (`/patients`)
- `GET /patients` - Paginated, searchable (`query`), filterable patient directory.
- `POST /patients` - Register a new patient (generates `P-XXXX` unique ID).
- `GET /patients/:id` - Full patient profile with allergies, medical history, consultations, and prescriptions.
- `PUT /patients/:id` - Update demographic and clinical profile information.

## 4. Medical Knowledge Base (`/medical-knowledge`)
- `GET /medical-knowledge/diseases` - Searchable catalog of Siddha diseases (Tamil & English).
- `POST /medical-knowledge/diseases` - Add disease entry with verification status.
- `GET /medical-knowledge/symptoms` - Searchable symptom dictionary with synonyms.
- `POST /medical-knowledge/symptoms` - Add verified symptom.
- `GET /medical-knowledge/medicines` - Formulations, dosage guidelines, Anupanam vehicles, and precautions.
- `POST /medical-knowledge/medicines` - Register verified medicine.
- `POST /medical-knowledge/import` - Batch CSV/Excel data ingestion with preview and validation.

## 5. Consultations (`/consultations`)
- `POST /consultations` - Create clinical consultation record with symptoms, duration, severity, and observations.
- `GET /consultations/:id` - Retrieve complete clinical encounter file.
- `GET /consultations/patient/:patientId` - Longitudinal consultation history for a patient.

## 6. Prescriptions (`/prescriptions`)
- `POST /prescriptions` - Authorize multi-medicine prescription linked to a consultation.
- `GET /prescriptions/:id` - Retrieve prescription details.
- `GET /prescriptions/:id/pdf` - Render and stream formatted clinical PDF.

## 7. Follow-ups (`/follow-ups`)
- `GET /follow-ups` - List follow-ups by date and status.
- `POST /follow-ups` - Schedule follow-up appointment.
- `PATCH /follow-ups/:id/status` - Mark completed, reschedule, or add treatment review.

