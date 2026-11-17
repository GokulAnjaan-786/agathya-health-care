'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Stethoscope,
  Plus,
  Loader2,
  CheckCircle,
  CheckCircle2,
  FileText,
  AlertTriangle,
  Eye,
  Sparkles,
  Utensils,
  Trash2,
  Check,
  X,
  Pill,
  Info,
  Calendar,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

function ConsultationsContent() {
  const { t, language } = useTranslation();
  const searchParams = useSearchParams();
  const queryPatientId = searchParams.get('patientId');
  const queryNew = searchParams.get('new');

  const [collapsed, setCollapsed] = useState(false);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWorkspace, setShowWorkspace] = useState(queryNew === 'true');
  const [submitting, setSubmitting] = useState(false);

  // Available options from DB
  const [patientList, setPatientList] = useState<any[]>([]);
  const [diseaseList, setDiseaseList] = useState<any[]>([]);
  const [symptomList, setSymptomList] = useState<any[]>([]);
  const [medicineList, setMedicineList] = useState<any[]>([]);

  // Workspace form state
  const [selectedPatientId, setSelectedPatientId] = useState(queryPatientId || '');
  const [chiefComplaints, setChiefComplaints] = useState('');
  const [clinicalObservations, setClinicalObservations] = useState('');
  const [naadiNotes, setNaadiNotes] = useState('Vatha-Pitha Naadi dominant. Normal rhythmic velocity.');
  const [tongueExamination, setTongueExamination] = useState('Normal pinkish hue, no thick white furring.');
  const [bp, setBp] = useState('120/80 mmHg');
  const [pulse, setPulse] = useState('72 bpm');
  const [weight, setWeight] = useState('65 kg');

  // Symptom Logging State
  const [symptomInputMode, setSymptomInputMode] = useState<'verified' | 'custom'>('verified');
  const [selectedSymptomId, setSelectedSymptomId] = useState('');
  const [customSymptomText, setCustomSymptomText] = useState('');
  const [symptomIsAbsent, setSymptomIsAbsent] = useState(false);
  const [symptomSeverity, setSymptomSeverity] = useState(6);
  const [symptomDuration, setSymptomDuration] = useState(14);
  const [symptomsAdded, setSymptomsAdded] = useState<any[]>([]);

  // CDSS State
  const [cdssLoading, setCdssLoading] = useState(false);
  const [cdssResults, setCdssResults] = useState<any>(null);
  const [expandedCdssDisease, setExpandedCdssDisease] = useState<string | null>(null);

  // Diagnosis
  const [selectedDiseaseId, setSelectedDiseaseId] = useState('');
  const [diagnosisNotes, setDiagnosisNotes] = useState('');

  // Prescription Items
  const [rxMedicines, setRxMedicines] = useState<any[]>([]);
  const [rxDietAdvice, setRxDietAdvice] = useState('Avoid excessive sour tamarind, pungent spices, and cold foods.');
  const [followUpDate, setFollowUpDate] = useState('');

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [cRes, pRes, dRes, sRes, mRes] = await Promise.all([
        ApiClient.consultations.list({ limit: 50 }),
        ApiClient.patients.list({ limit: 100 }),
        ApiClient.medical.diseases(),
        ApiClient.medical.symptoms(),
        ApiClient.medicines.list({ limit: 100, status: 'VERIFIED' }),
      ]);
      setConsultations(cRes.data || []);
      setPatientList(pRes.data || []);
      setDiseaseList(dRes || []);
      setSymptomList(sRes || []);
      setMedicineList(mRes.data || []);

      if (queryPatientId) {
        setSelectedPatientId(queryPatientId);
      } else if (pRes.data && pRes.data.length > 0 && !selectedPatientId) {
        setSelectedPatientId(pRes.data[0].id);
      }
      if (dRes && dRes.length > 0 && !selectedDiseaseId) {
        setSelectedDiseaseId(dRes[0].id);
      }
      if (queryNew === 'true') {
        setShowWorkspace(true);
      }
    } catch (e) {
      console.error('Failed to load consultation data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Trigger CDSS whenever symptomsAdded changes
  useEffect(() => {
    if (symptomsAdded.length === 0) {
      setCdssResults(null);
      return;
    }

    const runCdss = async () => {
      setCdssLoading(true);
      try {
        const presentSymptomIds = symptomsAdded
          .filter((s) => !s.isCustom && !s.isAbsent)
          .map((s) => s.symptomId);
        const absentSymptomIds = symptomsAdded
          .filter((s) => !s.isCustom && s.isAbsent)
          .map((s) => s.symptomId);
        const customSymptoms = symptomsAdded
          .filter((s) => s.isCustom)
          .map((s) => ({ name: s.name, isAbsent: s.isAbsent }));

        const result = await ApiClient.cdss.match({
          presentSymptomIds,
          absentSymptomIds,
          customSymptoms,
          patientId: selectedPatientId || undefined,
        });

        setCdssResults(result);
        if (result?.matches?.length > 0) {
          setExpandedCdssDisease(result.matches[0].diseaseId);
        }
      } catch (err) {
        console.error('CDSS evaluation error:', err);
      } finally {
        setCdssLoading(false);
      }
    };

    runCdss();
  }, [symptomsAdded, selectedPatientId]);

  const addSymptom = () => {
    if (symptomInputMode === 'verified') {
      if (!selectedSymptomId) return;
      if (symptomsAdded.some((s) => !s.isCustom && s.symptomId === selectedSymptomId)) {
        alert(language === 'ta' ? 'இந்தக் குறி ஏற்கனவே சேர்க்கப்பட்டுவிட்டது.' : 'This verified symptom has already been logged.');
        return;
      }
      const sym = symptomList.find((s) => s.id === selectedSymptomId);
      if (!sym) return;

      setSymptomsAdded([
        ...symptomsAdded,
        {
          symptomId: sym.id,
          name: sym.englishName,
          tamilName: sym.tamilName,
          isAbsent: symptomIsAbsent,
          isCustom: false,
          severity: symptomSeverity,
          durationDays: symptomDuration,
        },
      ]);
      setSelectedSymptomId('');
    } else {
      if (!customSymptomText.trim()) return;
      const cleanName = customSymptomText.trim();
      if (symptomsAdded.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
        alert(language === 'ta' ? 'இந்தக் குறி ஏற்கனவே சேர்க்கப்பட்டுவிட்டது.' : 'This symptom name has already been logged.');
        return;
      }

      setSymptomsAdded([
        ...symptomsAdded,
        {
          name: cleanName,
          tamilName: null,
          isAbsent: symptomIsAbsent,
          isCustom: true,
          severity: symptomSeverity,
          durationDays: symptomDuration,
        },
      ]);
      setCustomSymptomText('');
    }
  };

  const removeSymptom = (index: number) => {
    setSymptomsAdded(symptomsAdded.filter((_, idx) => idx !== index));
  };

  const addPrescriptionItem = (medId: string) => {
    const med = medicineList.find((m) => m.id === medId);
    if (!med) return;
    const inst = med.instructions?.[0];
    setRxMedicines([
      ...rxMedicines,
      {
        medicineId: med.id,
        name: med.nameEnglish || med.englishName,
        tamilName: med.nameTamil || med.tamilName,
        dosage: inst?.prescribedDosage || '1 teaspoon (approx 2g)',
        frequency: inst?.frequency || '1 - 0 - 1 (Morning & Night)',
        daysCount: inst?.treatmentDuration ? parseInt(inst.treatmentDuration) || 15 : 15,
        vehicle: inst?.anupanam || inst?.vehicle || 'Warm water or honey',
        instructions: inst?.timing ? `Take ${inst.timing}` : 'Take after food.',
      },
    ]);
  };

  const removeRxMedicine = (index: number) => {
    setRxMedicines(rxMedicines.filter((_, idx) => idx !== index));
  };

  // CDSS Action 1: Doctor confirms disease assessment
  const handleConfirmAssessment = (matchedDisease: any) => {
    setSelectedDiseaseId(matchedDisease.diseaseId);
    const confirmedNote = language === 'ta'
      ? `மருத்துவர் ${matchedDisease.nameTamil || matchedDisease.nameEnglish} (${matchedDisease.coverageScore}% பொருத்த அடிப்படையில்) நோயறிதலை உறுதிசெய்தார்.`
      : `Doctor confirmed ${matchedDisease.nameEnglish} (${matchedDisease.nameTamil}) based on ${matchedDisease.coverageScore}% clinical database symptom concordance.`;
    setDiagnosisNotes(confirmedNote);
  };

  // CDSS Action 2: Doctor adopts verified formulation from CDSS directly into prescription
  const handleAddCdssMedicine = (med: any) => {
    const exists = rxMedicines.some((m) => m.medicineId === med.id);
    if (exists) {
      alert(t('validation.alreadyPrescribed', { name: med.nameEnglish }));
      return;
    }

    setRxMedicines([
      ...rxMedicines,
      {
        medicineId: med.id,
        name: med.nameEnglish,
        tamilName: med.nameTamil,
        dosage: med.dosage || '2 grams',
        frequency: med.frequency || '1 - 0 - 1 (Morning & Night)',
        daysCount: parseInt(med.duration) || 15,
        vehicle: med.vehicle || 'Honey / Warm Water',
        instructions: `Take ${med.timing?.replace(/_/g, ' ') || 'after food'}. ${med.morningInstructions ? `M: ${med.morningInstructions}; ` : ''}${med.nightInstructions ? `N: ${med.nightInstructions}` : ''}`,
      },
    ]);

    // Append Pathiyam restrictions if present
    const avoidList = med.pathiyam?.avoidedFoods || med.pathiyam?.foodsToAvoid || [];
    if (avoidList.length > 0) {
      const avoidStr = avoidList.join(', ');
      setRxDietAdvice((prev) => {
        const pathiyamNote = `Pathiyam (${language === 'ta' && med.nameTamil ? med.nameTamil : med.nameEnglish}): Avoid ${avoidStr}.`;
        return prev ? `${prev} | ${pathiyamNote}` : pathiyamNote;
      });
    }
  };

  const handleSubmitConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || !chiefComplaints) {
      alert(t('validation.enterComplaints'));
      return;
    }

    setSubmitting(true);
    try {
      await ApiClient.consultations.create({
        patientId: selectedPatientId,
        chiefComplaints,
        clinicalObservations,
        provisionalDisease: selectedDiseaseId
          ? diseaseList.find((d) => d.id === selectedDiseaseId)?.englishName
          : undefined,
        naadiNotes,
        tongueExamination,
        vitals: { bp, pulse, weight },
        symptoms: symptomsAdded.map((s) => ({
          symptomId: s.isCustom ? undefined : s.symptomId,
          customSymptomName: s.isCustom ? s.name : undefined,
          isAbsent: s.isAbsent,
          severity: s.severity,
          durationDays: s.durationDays,
        })),
        diagnosis: selectedDiseaseId
          ? {
              diseaseId: selectedDiseaseId,
              clinicalNotes: diagnosisNotes,
            }
          : undefined,
        clinicalIntelligenceSnapshot: cdssResults
          ? {
              snapshotId: `SNAP-${Date.now()}`,
              algorithmVersion: '1.0.0-siddha-cdss-deterministic',
              analysisTimestamp: new Date().toISOString(),
              medicalKnowledgeVersion: 'Siddha-AYUSH-v2026.1',
              evaluatedSymptoms: {
                presentCount: symptomsAdded.filter((s) => !s.isAbsent).length,
                absentCount: symptomsAdded.filter((s) => s.isAbsent).length,
                customCount: symptomsAdded.filter((s) => s.isCustom).length,
                total: symptomsAdded.length,
              },
              matches: cdssResults.matches || [],
              totalMatches: cdssResults.totalMatches || 0,
              clinicalDisclaimer: cdssResults.clinicalDisclaimer,
            }
          : undefined,
        prescription:
          rxMedicines.length > 0
            ? {
                doctorNotes: 'Take Siddha formulations strictly according to prescribed Pathiyam.',
                dietAdvice: rxDietAdvice,
                items: rxMedicines.map((m) => ({
                  medicineId: m.medicineId,
                  dosage: m.dosage,
                  frequency: m.frequency,
                  daysCount: parseInt(m.daysCount) || 15,
                  vehicle: m.vehicle,
                  instructions: m.instructions,
                })),
              }
            : undefined,
        followUp: followUpDate
          ? {
              scheduledDate: new Date(followUpDate).toISOString(),
              priority: 'NORMAL',
              reason: 'Progress check & Pathiyam review',
            }
          : undefined,
      });

      alert(t('validation.consultationSaved'));
      setShowWorkspace(false);
      setChiefComplaints('');
      setClinicalObservations('');
      setSymptomsAdded([]);
      setRxMedicines([]);
      fetchInitialData();
    } catch (err: any) {
      alert(`Consultation creation failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2 font-serif">
                <Stethoscope className="w-6 h-6 text-[#16834A]" />
                <span>{t('consultation.title')}</span>
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('consultation.subtitle')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowWorkspace(!showWorkspace)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showWorkspace ? t('consultation.closeWorkspace') : t('consultation.startNew')}</span>
            </button>
          </div>

          {/* New Consultation Clinical Workspace */}
          {showWorkspace && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E9E3] shadow-md space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-emerald-100 text-[#103D2F]">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#103D2F] font-serif">{t('consultation.workspaceTitle')}</h3>
                    <p className="text-xs text-[#77827B]">{t('consultation.workspaceSubtitle')}</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmitConsultation} className="space-y-6">
                {/* 1. Patient Selection & Vitals */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-gray-50/70 border border-gray-100">
                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.selectPatient')} *</label>
                    <select
                      value={selectedPatientId}
                      onChange={(e) => setSelectedPatientId(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#E6E9E3] rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[#16834A]/30"
                    >
                      {patientList.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.patientCode} - {p.fullName} ({p.age} {t('common.yrs')}, {p.gender})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.bp')}</label>
                    <input
                      type="text"
                      value={bp}
                      onChange={(e) => setBp(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#E6E9E3] rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.pulse')}</label>
                    <input
                      type="text"
                      value={pulse}
                      onChange={(e) => setPulse(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#E6E9E3] rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.weight')}</label>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#E6E9E3] rounded-xl text-xs font-mono"
                    />
                  </div>
                </div>

                {/* 2. Chief Complaints & Observations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.chiefComplaints')} *</label>
                    <textarea
                      rows={3}
                      required
                      value={chiefComplaints}
                      onChange={(e) => setChiefComplaints(e.target.value)}
                      placeholder={t('consultation.chiefComplaintsPlaceholder')}
                      className="w-full p-3 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">{t('consultation.observations')}</label>
                    <textarea
                      rows={3}
                      value={clinicalObservations}
                      onChange={(e) => setClinicalObservations(e.target.value)}
                      placeholder={t('consultation.observationsPlaceholder')}
                      className="w-full p-3 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30"
                    />
                  </div>
                </div>

                {/* 3. Siddha Traditional Examination (Naadi & Tongue) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-emerald-50/30 border border-emerald-100">
                  <div>
                    <label className="block text-xs font-bold text-[#103D2F] mb-1">
                      {t('consultation.naadiNotes')}
                    </label>
                    <input
                      type="text"
                      value={naadiNotes}
                      onChange={(e) => setNaadiNotes(e.target.value)}
                      className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs text-[#19251F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#103D2F] mb-1">
                      {t('consultation.tongueExam')}
                    </label>
                    <input
                      type="text"
                      value={tongueExamination}
                      onChange={(e) => setTongueExamination(e.target.value)}
                      className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs text-[#19251F]"
                    />
                  </div>
                </div>

                {/* 4. Manual Symptom Entry with Present / Ruled Out & Custom options */}
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-[#19251F] uppercase tracking-wider">
                        {t('consultation.symptomEvalTitle')}
                      </h4>
                      <p className="text-[11px] text-[#77827B]">
                        {t('consultation.symptomEvalSubtitle')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 p-0.5 bg-gray-200/70 rounded-lg text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSymptomInputMode('verified')}
                        className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                          symptomInputMode === 'verified'
                            ? 'bg-white text-[#103D2F] shadow-xs'
                            : 'text-gray-600 hover:text-[#103D2F]'
                        }`}
                      >
                        {t('consultation.verifiedSigns')} ({symptomList.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSymptomInputMode('custom')}
                        className={`px-3 py-1 rounded-md font-semibold transition cursor-pointer ${
                          symptomInputMode === 'custom'
                            ? 'bg-white text-[#103D2F] shadow-xs'
                            : 'text-gray-600 hover:text-[#103D2F]'
                        }`}
                      >
                        {t('consultation.customSymptom')}
                      </button>
                    </div>
                  </div>

                  {/* Input row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-gray-700 mb-1">
                        {symptomInputMode === 'verified' ? t('consultation.selectVerifiedSign') : t('consultation.customSymptom')}
                      </label>
                      {symptomInputMode === 'verified' ? (
                        <select
                          value={selectedSymptomId}
                          onChange={(e) => setSelectedSymptomId(e.target.value)}
                          className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                        >
                          <option value="">{t('consultation.selectVerifiedSign')}</option>
                          {symptomList.map((s) => {
                            const label = language === 'ta' && s.tamilName
                              ? `${s.tamilName} (${s.englishName})`
                              : `${s.englishName} (${s.tamilName})`;
                            return (
                              <option key={s.id} value={s.id}>
                                {label}
                              </option>
                            );
                          })}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={customSymptomText}
                          onChange={(e) => setCustomSymptomText(e.target.value)}
                          placeholder={t('consultation.customSymptomPlaceholder')}
                          className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                        />
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-medium text-gray-700 mb-1">{t('consultation.clinicalStatus')}</label>
                      <div className="flex items-center gap-3 h-9 px-2 bg-white border border-gray-200 rounded-lg">
                        <label className="flex items-center gap-1.5 text-xs text-emerald-800 cursor-pointer">
                          <input
                            type="radio"
                            name="symptomStatus"
                            checked={!symptomIsAbsent}
                            onChange={() => setSymptomIsAbsent(false)}
                            className="text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="font-semibold text-[11px]">{t('consultation.present')}</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs text-red-700 cursor-pointer">
                          <input
                            type="radio"
                            name="symptomStatus"
                            checked={symptomIsAbsent}
                            onChange={() => setSymptomIsAbsent(true)}
                            className="text-red-600 focus:ring-red-500"
                          />
                          <span className="font-semibold text-[11px]">{t('consultation.ruledOut')}</span>
                        </label>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-gray-700 mb-1">
                        {t('consultation.severity')}: {symptomSeverity}/10
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={symptomSeverity}
                        onChange={(e) => setSymptomSeverity(parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>

                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-medium text-gray-700 mb-1">{t('consultation.daysHeader')}</label>
                      <input
                        type="number"
                        min="1"
                        value={symptomDuration}
                        onChange={(e) => setSymptomDuration(parseInt(e.target.value))}
                        className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={addSymptom}
                        className="w-full py-2 px-3 bg-[#103D2F] text-white rounded-lg text-xs font-bold hover:bg-[#092C23] transition cursor-pointer"
                      >
                        {t('consultation.addSign')}
                      </button>
                    </div>
                  </div>

                  {/* Added symptoms list with remove action */}
                  {symptomsAdded.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {symptomsAdded.map((s, idx) => {
                        const displayName = language === 'ta' && s.tamilName
                          ? `${s.tamilName} (${s.name})`
                          : `${s.name}${s.tamilName ? ` (${s.tamilName})` : ''}`;

                        return (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                              s.isAbsent
                                ? 'bg-red-50 text-red-800 border-red-200 line-through'
                                : s.isCustom
                                ? 'bg-blue-50 text-blue-900 border-blue-200'
                                : 'bg-emerald-100 text-[#103D2F] border-emerald-300'
                            }`}
                          >
                            {s.isAbsent ? `✕ ${t('consultation.ruledOut')}: ` : '✓ '}
                            {displayName}
                            {s.isCustom && ` [${t('consultation.customSymptom')}]`} • {t('consultation.severity')}: {s.severity}/10 • {s.durationDays}d
                            <button
                              type="button"
                              onClick={() => removeSymptom(idx)}
                              className="hover:text-red-700 ml-1 p-0.5 cursor-pointer"
                              title="Remove"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 5. CLINICAL DECISION SUPPORT (CDSS) MODULE */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#103D2F]/5 via-white to-[#C9A64B]/5 border-2 border-[#16834A]/30 space-y-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-[#103D2F]/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#103D2F] to-[#16834A] text-[#C9A64B] flex items-center justify-center shadow-sm">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#103D2F] flex items-center gap-2 font-serif">
                          {t('cdss.title')}
                        </h4>
                        <p className="text-[11px] text-[#103D2F]/60">
                          {t('cdss.subtitle')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {cdssLoading && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#16834A] font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          {t('cdss.evaluating')}
                        </span>
                      )}
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#103D2F]/70 bg-white px-2.5 py-1 rounded-full border border-[#103D2F]/10">
                        {t('cdss.evidenceGrounded')}
                      </span>
                    </div>
                  </div>

                  {/* MANDATORY CLINICAL DISCLAIMER BANNER */}
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">{t('cdss.disclaimerTitle')}: </span>
                      {t('cdss.disclaimerText')}
                    </div>
                  </div>

                  {/* CDSS Content Area */}
                  {symptomsAdded.length === 0 ? (
                    <div className="text-center py-6 bg-white/60 rounded-xl border border-dashed border-[#103D2F]/15">
                      <Sparkles className="w-8 h-8 text-[#C9A64B]/60 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-[#103D2F]">{t('cdss.noSymptomsYet')}</p>
                      <p className="text-[11px] text-[#103D2F]/60 max-w-md mx-auto mt-1">
                        {t('cdss.noSymptomsYetDesc')}
                      </p>
                    </div>
                  ) : cdssLoading ? (
                    <div className="py-8 text-center bg-white/60 rounded-xl border border-[#103D2F]/10">
                      <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                      <p className="text-xs font-medium text-[#103D2F]">{t('cdss.runningAnalysis')}</p>
                    </div>
                  ) : !cdssResults || !cdssResults.matches || cdssResults.matches.length === 0 ? (
                    <div className="text-center py-6 bg-white/60 rounded-xl border border-[#103D2F]/10">
                      <Info className="w-7 h-7 text-[#103D2F]/40 mx-auto mb-1.5" />
                      <p className="text-xs font-semibold text-[#103D2F]">{t('cdss.noMatches')}</p>
                      <p className="text-[11px] text-[#103D2F]/60 max-w-md mx-auto mt-1">
                        {cdssResults?.message ||
                          (language === 'ta'
                            ? 'உள்ளிட்ட குறிகுணங்களுக்கு நேரடிப் பொருத்தங்கள் தரவுத்தளத்தில் இல்லை.'
                            : 'The entered symptoms do not currently have mapped diseases in the database.')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="text-xs text-[#103D2F]/70 font-medium">
                        {cdssResults.matches.length === 1
                          ? t('cdss.identifiedMatches', { count: cdssResults.matches.length, symptoms: cdssResults.evaluatedSymptomCount })
                          : t('cdss.identifiedMatchesPlural', { count: cdssResults.matches.length, symptoms: cdssResults.evaluatedSymptomCount })}
                      </div>

                      {cdssResults.matches.map((match: any) => {
                        const isSelected = selectedDiseaseId === match.diseaseId;
                        const isExpanded = expandedCdssDisease === match.diseaseId;
                        const primaryName = language === 'ta' && match.nameTamil ? match.nameTamil : match.nameEnglish;
                        const secondaryName = language === 'ta' && match.nameTamil ? match.nameEnglish : match.nameTamil;

                        return (
                          <div
                            key={match.diseaseId}
                            className={`bg-white rounded-xl border transition-all overflow-hidden ${
                              isSelected
                                ? 'border-[#16834A] ring-2 ring-[#16834A]/20 shadow-md'
                                : 'border-[#103D2F]/10 hover:border-[#103D2F]/30'
                            }`}
                          >
                            {/* Disease Match Header */}
                            <div className="p-4 bg-gradient-to-r from-gray-50/50 to-white flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[10px] font-bold bg-[#103D2F]/5 px-2 py-0.5 rounded text-[#103D2F]">
                                    {match.diseaseCode}
                                  </span>
                                  <h5 className="text-sm font-bold text-[#103D2F] font-serif">
                                    {primaryName}
                                  </h5>
                                  {secondaryName && (
                                    <span className="text-xs font-serif font-medium text-[#16834A]">
                                      ({secondaryName})
                                    </span>
                                  )}
                                  {match.hasCardinalMatch && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full shadow-xs">
                                      {t('cdss.cardinalMatch')}
                                    </span>
                                  )}
                                  {match.cardinalAbsent && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-900 bg-red-100 border border-red-300 px-2 py-0.5 rounded-full">
                                      {t('cdss.cardinalAbsent')}
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                                      {t('cdss.confirmedDiagnosisBadge')}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#103D2F]/60 line-clamp-1">
                                  {match.description}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-between md:justify-end">
                                {/* Database Coverage Meter */}
                                <div className="text-right">
                                  <div className="text-xs font-bold text-[#103D2F]">
                                    {t('cdss.coverageScore', { score: match.coverageScore })}
                                  </div>
                                  <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden mt-0.5">
                                    <div
                                      className={`h-full rounded-full ${
                                        match.coverageScore >= 75
                                          ? 'bg-emerald-600'
                                          : match.coverageScore >= 50
                                          ? 'bg-[#C9A64B]'
                                          : 'bg-amber-500'
                                      }`}
                                      style={{ width: `${match.coverageScore}%` }}
                                    ></div>
                                  </div>
                                  <span className="text-[9px] text-[#103D2F]/50 block mt-0.5">
                                    {t('cdss.signsMapped', { matched: match.matchedCount, total: match.totalDiseaseSymptoms })}
                                  </span>
                                </div>

                                {/* Doctor Confirmation Button */}
                                <button
                                  type="button"
                                  onClick={() => handleConfirmAssessment(match)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white cursor-default'
                                      : 'bg-[#103D2F] hover:bg-[#092C23] text-white shadow-sm'
                                  }`}
                                >
                                  {isSelected ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      {t('cdss.confirmedBtn')}
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      {t('cdss.confirmAssessmentBtn')}
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setExpandedCdssDisease(isExpanded ? null : match.diseaseId)}
                                  className="text-xs text-[#103D2F]/60 hover:text-[#103D2F] px-2 py-1 rounded bg-gray-100 font-medium cursor-pointer"
                                >
                                  {isExpanded ? t('cdss.hideDetailsBtn') : t('cdss.viewDetailsBtn')}
                                </button>
                              </div>
                            </div>

                            {/* Factual Match Rationale Box */}
                            <div className="px-4 py-2 bg-emerald-50/50 border-t border-emerald-100 text-xs text-emerald-950 flex items-start gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-[#C9A64B] shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <span className="font-bold text-[#103D2F]">{t('cdss.matchRationale')}: </span>
                                <span>{match.explanation || match.matchReason}</span>
                              </div>
                            </div>

                            {/* Expanded Disease & Formulation Details */}
                            {isExpanded && (
                              <div className="p-4 border-t border-[#103D2F]/10 space-y-4 bg-gray-50/40">
                                {/* Matching, Absent & Unassessed Breakdown */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                  {/* Matched symptoms */}
                                  <div className="bg-white p-3 rounded-lg border border-emerald-100">
                                    <div className="font-bold text-emerald-800 flex items-center gap-1 mb-2">
                                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                                      {t('cdss.presentSigns')} ({match.matchedSymptoms?.length || 0})
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {match.matchedSymptoms?.map((sym: any) => {
                                        const sName = language === 'ta' && sym.nameTamil ? sym.nameTamil : sym.nameEnglish;
                                        return (
                                          <span
                                            key={sym.id}
                                            className={`text-[11px] px-2 py-0.5 rounded-md font-medium ${
                                              sym.isCardinal
                                                ? 'bg-amber-100 text-amber-900 border border-amber-300 font-bold'
                                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                            }`}
                                          >
                                            ✓ {sName} {sym.isCardinal && `(${t('symptoms.isCardinal')})`}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Ruled out symptoms */}
                                  <div className="bg-white p-3 rounded-lg border border-red-100">
                                    <div className="font-bold text-red-800 flex items-center gap-1 mb-2">
                                      <X className="w-3.5 h-3.5 text-red-600" />
                                      {t('cdss.ruledOutSigns')} ({match.absentSymptoms?.length || 0})
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {match.absentSymptoms && match.absentSymptoms.length > 0 ? (
                                        match.absentSymptoms.map((sym: any) => {
                                          const sName = language === 'ta' && sym.nameTamil ? sym.nameTamil : sym.nameEnglish;
                                          return (
                                            <span
                                              key={sym.id}
                                              className="text-[11px] px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200"
                                            >
                                              ✕ {sName}
                                            </span>
                                          );
                                        })
                                      ) : (
                                        <span className="text-[11px] text-gray-500 italic">{t('cdss.noneRuledOut')}</span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Unassessed symptoms */}
                                  <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <div className="font-bold text-gray-700 flex items-center gap-1 mb-2">
                                      <Info className="w-3.5 h-3.5 text-gray-400" />
                                      {t('cdss.unassessedSigns')} ({match.unassessedSymptoms?.length || 0})
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {match.unassessedSymptoms && match.unassessedSymptoms.length > 0 ? (
                                        match.unassessedSymptoms.map((sym: any) => {
                                          const sName = language === 'ta' && sym.nameTamil ? sym.nameTamil : sym.nameEnglish;
                                          return (
                                            <span
                                              key={sym.id}
                                              className="text-[11px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 border border-gray-200"
                                            >
                                              ○ {sName}
                                            </span>
                                          );
                                        })
                                      ) : (
                                        <span className="text-[11px] text-emerald-700 font-medium">
                                          {t('cdss.allAssessed')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Mapped Verified Formulations for this Disease */}
                                <div className="space-y-2 pt-1">
                                  <div className="flex items-center justify-between">
                                    <h6 className="text-xs font-bold text-[#103D2F] flex items-center gap-1.5">
                                      <Pill className="w-3.5 h-3.5 text-[#16834A]" />
                                      {t('cdss.verifiedFormulations', { disease: primaryName })} ({match.medicines?.length || 0})
                                    </h6>
                                    <span className="text-[10px] text-[#103D2F]/60">
                                      {t('cdss.pharmacopoeiaApproved')}
                                    </span>
                                  </div>

                                  {match.hasVerifiedMedicines && match.medicines && match.medicines.length > 0 ? (
                                    <div className="space-y-2.5">
                                      {match.medicines.map((med: any) => {
                                        const isPrescribed = rxMedicines.some((m) => m.medicineId === med.id);
                                        const mPrimary = language === 'ta' && med.nameTamil ? med.nameTamil : med.nameEnglish;
                                        const mSecondary = language === 'ta' && med.nameTamil ? med.nameEnglish : med.nameTamil;

                                        return (
                                          <div
                                            key={med.id}
                                            className="bg-white p-3.5 rounded-xl border border-[#103D2F]/10 hover:border-[#16834A]/40 transition text-xs space-y-2"
                                          >
                                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                                              <div>
                                                <div className="flex items-center gap-2">
                                                  <span className="font-bold text-[#103D2F] text-sm">
                                                    {mPrimary}
                                                  </span>
                                                  {mSecondary && (
                                                    <span className="text-[#16834A] font-serif font-medium">
                                                      ({mSecondary})
                                                    </span>
                                                  )}
                                                  <span className="text-[10px] font-semibold bg-[#103D2F]/5 px-2 py-0.5 rounded text-[#103D2F]">
                                                    {med.formulationType}
                                                  </span>
                                                </div>
                                                {med.ingredients && (
                                                  <p className="text-[11px] text-gray-600 mt-0.5">
                                                    <span className="font-medium text-gray-700">{t('medicines.ingredients')}: </span>
                                                    {med.ingredients}
                                                  </p>
                                                )}
                                              </div>

                                              <button
                                                type="button"
                                                onClick={() => handleAddCdssMedicine(med)}
                                                disabled={isPrescribed}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                                  isPrescribed
                                                    ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                                                    : 'bg-[#16834A] hover:bg-[#126b3c] text-white shadow-sm'
                                                }`}
                                              >
                                                {isPrescribed ? (
                                                  <>
                                                    <Check className="w-3.5 h-3.5" />
                                                    {t('cdss.addedInRx')}
                                                  </>
                                                ) : (
                                                  <>
                                                    <Plus className="w-3.5 h-3.5" />
                                                    {t('cdss.addToRx')}
                                                  </>
                                                )}
                                              </button>
                                            </div>

                                            {/* Formulation Posology & Pathiyam Summary */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 border-t border-gray-100 text-[11px]">
                                              <div className="bg-[#F7F5EF] p-2.5 rounded-lg border border-[#103D2F]/10">
                                                <span className="font-bold text-[#103D2F] block mb-0.5">
                                                  {t('cdss.dosageAndAdmin')}:
                                                </span>
                                                <span className="text-gray-700">
                                                  {t('intelligence.dosage')}: {med.dosage} • {t('intelligence.vehicle')}: {med.vehicle} • {t('intelligence.timing')}: {med.timing?.replace(/_/g, ' ')}
                                                </span>
                                              </div>

                                              <div className="bg-amber-50/70 p-2.5 rounded-lg border border-amber-200/60">
                                                <span className="font-bold text-amber-900 block mb-0.5">
                                                  {t('cdss.pathiyamRegimen')}:
                                                </span>
                                                <div className="space-y-0.5">
                                                  {med.pathiyam?.avoidedFoods?.length > 0 && (
                                                    <span className="text-red-800 block">
                                                      <span className="font-medium">{t('cdss.pathiyamAvoid')}:</span> {med.pathiyam.avoidedFoods.join(', ')}
                                                    </span>
                                                  )}
                                                  {med.pathiyam?.allowedFoods?.length > 0 && (
                                                    <span className="text-emerald-800 block">
                                                      <span className="font-medium">{t('cdss.pathiyamAllowed')}:</span> {med.pathiyam.allowedFoods.join(', ')}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div className="bg-amber-50/80 border border-amber-200 p-3 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                      <span>
                                        {match.noMedicineNotice || t('cdss.noMedicinesMappedNotice')}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 6. Siddha Clinical Diagnosis */}
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#103D2F] uppercase tracking-wider font-serif">
                      {t('consultation.confirmedDiagnosis')}
                    </h4>
                    <span className="text-[11px] text-[#16834A] font-semibold">
                      {t('consultation.confirmedByDoctor')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-800 mb-1">{t('consultation.verifiedDisease')}</label>
                      <select
                        value={selectedDiseaseId}
                        onChange={(e) => setSelectedDiseaseId(e.target.value)}
                        className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs font-bold text-[#103D2F]"
                      >
                        {diseaseList.map((d) => {
                          const dLabel = language === 'ta' && d.tamilName
                            ? `${d.code} - ${d.tamilName} (${d.englishName})`
                            : `${d.code} - ${d.englishName} (${d.tamilName})`;
                          return (
                            <option key={d.id} value={d.id}>
                              {dLabel}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-800 mb-1">{t('consultation.diagnosisNotes')}</label>
                      <input
                        type="text"
                        value={diagnosisNotes}
                        onChange={(e) => setDiagnosisNotes(e.target.value)}
                        placeholder={t('consultation.diagnosisNotesPlaceholder')}
                        className="w-full p-2.5 bg-white border border-emerald-200 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 7. Multi-Medicine Prescription Builder */}
                <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#19251F] uppercase tracking-wider flex items-center gap-2 font-serif">
                      <Pill className="w-4 h-4 text-[#16834A]" />
                      <span>{t('consultation.prescriptionTitle')}</span>
                    </h4>
                    <span className="text-[11px] text-[#77827B]">
                      {rxMedicines.length === 1
                        ? t('consultation.formulationsPrescribed', { count: rxMedicines.length })
                        : t('consultation.formulationsPrescribedPlural', { count: rxMedicines.length })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <select
                      id="medSelectPicker"
                      className="p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium flex-1"
                    >
                      <option value="">{t('consultation.selectFormulation')}</option>
                      {medicineList.map((m) => {
                        const mLabel = language === 'ta' && (m.nameTamil || m.tamilName)
                          ? `${m.code} - ${m.nameTamil || m.tamilName} (${m.nameEnglish || m.englishName}) - ${m.formulationType}`
                          : `${m.code} - ${m.nameEnglish || m.englishName} (${m.nameTamil || m.tamilName}) - ${m.formulationType}`;
                        return (
                          <option key={m.id} value={m.id}>
                            {mLabel}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const sel = document.getElementById('medSelectPicker') as HTMLSelectElement;
                        if (sel && sel.value) addPrescriptionItem(sel.value);
                      }}
                      className="px-4 py-2.5 bg-[#16834A] text-white rounded-xl text-xs font-bold hover:bg-[#103D2F] transition cursor-pointer"
                    >
                      {t('consultation.addPrescriptionItem')}
                    </button>
                  </div>

                  {/* Table of added medicines */}
                  {rxMedicines.length > 0 && (
                    <div className="overflow-x-auto mt-3">
                      <table className="w-full text-xs text-left bg-white rounded-xl border border-gray-200">
                        <thead className="bg-gray-100 text-[10px] uppercase text-gray-600 font-bold">
                          <tr>
                            <th className="p-2.5">{t('consultation.medicineHeader')}</th>
                            <th className="p-2.5">{t('consultation.dosageHeader')}</th>
                            <th className="p-2.5">{t('consultation.frequencyHeader')}</th>
                            <th className="p-2.5">{t('consultation.daysHeader')}</th>
                            <th className="p-2.5">{t('consultation.vehicleHeader')}</th>
                            <th className="p-2.5 text-right">{t('common.actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {rxMedicines.map((m, idx) => (
                            <tr key={idx}>
                              <td className="p-2.5 font-bold text-[#103D2F]">
                                <div>{language === 'ta' && m.tamilName ? m.tamilName : m.name}</div>
                                <div className="text-[10px] text-[#16834A] font-serif font-normal">
                                  {language === 'ta' && m.tamilName ? m.name : m.tamilName}
                                </div>
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={m.dosage}
                                  onChange={(e) => {
                                    const copy = [...rxMedicines];
                                    copy[idx].dosage = e.target.value;
                                    setRxMedicines(copy);
                                  }}
                                  className="w-24 p-1 border rounded text-xs"
                                />
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={m.frequency}
                                  onChange={(e) => {
                                    const copy = [...rxMedicines];
                                    copy[idx].frequency = e.target.value;
                                    setRxMedicines(copy);
                                  }}
                                  className="w-36 p-1 border rounded text-xs"
                                />
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="number"
                                  value={m.daysCount}
                                  onChange={(e) => {
                                    const copy = [...rxMedicines];
                                    copy[idx].daysCount = e.target.value;
                                    setRxMedicines(copy);
                                  }}
                                  className="w-16 p-1 border rounded text-xs"
                                />
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={m.vehicle}
                                  onChange={(e) => {
                                    const copy = [...rxMedicines];
                                    copy[idx].vehicle = e.target.value;
                                    setRxMedicines(copy);
                                  }}
                                  className="w-36 p-1 border rounded text-xs"
                                />
                              </td>
                              <td className="p-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeRxMedicine(idx)}
                                  className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                                  title="Remove formulation"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="pt-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-[#16834A]" />
                      {t('consultation.dietAdvice')}
                    </label>
                    <textarea
                      rows={2}
                      value={rxDietAdvice}
                      onChange={(e) => setRxDietAdvice(e.target.value)}
                      placeholder={t('consultation.dietAdvicePlaceholder')}
                      className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs resize-none"
                    />
                  </div>
                </div>

                {/* 8. Follow-up scheduling */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#19251F] mb-1">
                      {t('consultation.scheduleFollowupDate')}
                    </label>
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* Action triggers */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowWorkspace(false)}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md disabled:opacity-70 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{t('consultation.saveAndGenerateRx')}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Consultation History Table */}
          <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#103D2F] font-serif">{t('consultation.recentEncounters')}</h3>
              <span className="text-xs text-[#77827B]">
                {t('consultation.consultationsRecorded', { count: consultations.length })}
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center text-[#77827B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                <p className="text-xs">{t('consultation.loadingRecords')}</p>
              </div>
            ) : consultations.length === 0 ? (
              <div className="p-12 text-center text-[#77827B]">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-bold">{t('consultation.noConsultationsYet')}</p>
                <p className="text-xs mt-1">{t('consultation.noConsultationsDesc')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">{t('consultation.consultationNo')}</th>
                      <th className="py-3 px-4">{t('consultation.patientName')}</th>
                      <th className="py-3 px-4">{t('consultation.encounterDate')}</th>
                      <th className="py-3 px-4">{t('consultation.diagnosisCol')}</th>
                      <th className="py-3 px-4">{t('consultation.complaintsCol')}</th>
                      <th className="py-3 px-4">{t('common.status')}</th>
                      <th className="py-3 px-4 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {consultations.map((c) => {
                      const disease = c.diagnoses?.[0]?.disease;
                      const diseaseLabel = disease
                        ? (language === 'ta' && disease.tamilName ? `${disease.tamilName} (${disease.englishName})` : `${disease.englishName} (${disease.tamilName})`)
                        : (c.provisionalDisease || t('consultation.generalConsultation'));

                      return (
                        <tr key={c.id} className="hover:bg-emerald-50/20 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">{c.consultationNumber}</td>
                          <td className="py-3.5 px-4 font-bold text-[#19251F]">
                            <Link href={`/patients/${c.patient?.id}`} className="hover:text-[#16834A]">
                              {c.patient?.fullName}
                            </Link>
                          </td>
                          <td className="py-3.5 px-4 text-[#77827B]">
                            {new Date(c.consultationDate).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#103D2F]">
                            {diseaseLabel}
                          </td>
                          <td className="py-3.5 px-4 text-[#77827B] max-w-xs truncate" title={c.chiefComplaints}>
                            {c.chiefComplaints}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E8F3E9] text-[#16834A]">
                              {c.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/consultations/${c.id}/intelligence`}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-[#103D2F] border border-emerald-200 hover:bg-emerald-100 transition shadow-xs"
                                title={t('consultation.intelligenceAction')}
                              >
                                <Sparkles className="w-3.5 h-3.5 text-[#C9A64B]" />
                                <span>{t('consultation.intelligenceAction')}</span>
                              </Link>
                              <Link
                                href={`/patients/${c.patient?.id}`}
                                className="inline-flex p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
                                title={t('patients.viewRecord')}
                              >
                                <Eye className="w-4 h-4" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ConsultationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
        </div>
      }
    >
      <ConsultationsContent />
    </Suspense>
  );
}
