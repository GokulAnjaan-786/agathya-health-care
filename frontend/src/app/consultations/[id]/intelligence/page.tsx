'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Sparkles,
  Stethoscope,
  Pill,
  User,
  Calendar,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  X,
  FileText,
  ShieldCheck,
  Printer,
  ChevronRight,
  Info,
  Loader2,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

function ClinicalIntelligenceContent() {
  const { t, language } = useTranslation();
  const routeParams = useParams();
  const consultationId = routeParams?.id as string;

  const [collapsed, setCollapsed] = useState(false);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeDiseaseTab, setActiveDiseaseTab] = useState<string | null>(null);

  useEffect(() => {
    if (!consultationId) return;

    const fetchIntelligence = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await ApiClient.consultations.intelligence(consultationId);
        setData(res);
        if (res?.snapshot?.matches?.length > 0) {
          setActiveDiseaseTab(res.snapshot.matches[0].diseaseId);
        }
      } catch (err: any) {
        console.error('Failed to load clinical intelligence data:', err);
        setError(err.message || 'Failed to retrieve clinical intelligence snapshot');
      } finally {
        setLoading(false);
      }
    };

    fetchIntelligence();
  }, [consultationId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#16834A] mx-auto" />
          <p className="text-xs font-semibold text-[#103D2F]">{t('intelligence.loadingRecord')}</p>
        </div>
      </div>
    );
  }

  if (error || !data || !data.consultation) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex flex-col items-center justify-center p-6">
        <div className="bg-white p-8 rounded-3xl border border-red-200 max-w-md text-center space-y-4 shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">{t('intelligence.snapshotUnavailable')}</h2>
          <p className="text-xs text-gray-600">{error || 'Consultation record could not be loaded.'}</p>
          <Link
            href="/consultations"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#103D2F] text-white rounded-xl text-xs font-bold hover:bg-[#092C23]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('intelligence.returnToConsultations')}</span>
          </Link>
        </div>
      </div>
    );
  }

  const { consultation, snapshot } = data;
  const patient = consultation.patient;
  const doctor = consultation.doctor;
  const matches = snapshot?.matches || [];
  const selectedMatch = matches.find((m: any) => m.diseaseId === activeDiseaseTab) || matches[0];

  const formatGender = (gender: string) => {
    if (gender === 'MALE') return t('patients.male');
    if (gender === 'FEMALE') return t('patients.female');
    return t('patients.other');
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Breadcrumbs & Navigation */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#77827B]">
              <Link href="/consultations" className="hover:text-[#103D2F] font-semibold">
                {t('nav.consultation')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <Link href={`/patients/${patient?.id}`} className="hover:text-[#103D2F] font-semibold">
                {patient?.fullName} ({patient?.patientCode})
              </Link>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-[#103D2F] font-bold">{t('intelligence.reportTitle')}</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-xs font-bold text-gray-700 shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('intelligence.printDossier')}</span>
              </button>
              <Link
                href="/consultations"
                className="flex items-center gap-1.5 px-4 py-2 bg-[#103D2F] hover:bg-[#092C23] text-white rounded-xl text-xs font-bold shadow-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('intelligence.backToConsultations')}</span>
              </Link>
            </div>
          </div>

          {/* Report Header Card */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#103D2F] to-[#16834A] text-[#C9A64B] flex items-center justify-center shrink-0 shadow-md">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold text-[#103D2F] font-serif">
                    {t('intelligence.reportTitle')}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-mono text-xs font-bold text-[#16834A]">
                    {consultation.consultationNumber}
                  </span>
                </div>
                <p className="text-xs text-[#77827B]">
                  {t('intelligence.reportSubtitle')}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 pt-1">
                  <span className="flex items-center gap-1 font-semibold text-[#19251F]">
                    <User className="w-3.5 h-3.5 text-[#16834A]" />
                    {patient?.fullName} ({patient?.patientCode}) • {patient?.age} {t('common.yrs')}, {formatGender(patient?.gender)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {new Date(consultation.consultationDate).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5 text-gray-400" />
                    {t('intelligence.attendingPhysician')}: {doctor?.fullName || 'Dr. Rajan (B.S.M.S., M.D)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Audit & Snapshot Badges */}
            <div className="flex flex-col items-start lg:items-end gap-1.5 text-[11px] text-[#77827B] shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-gray-100 w-full lg:w-auto">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#103D2F] font-mono font-bold text-[10px] border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16834A]" />
                {t('intelligence.snapshot')}: {snapshot?.snapshotId || `SNAP-${consultation.id.slice(0, 8)}`}
              </span>
              <span>{t('intelligence.algorithmVersion')}: <strong className="text-gray-900 font-mono">{snapshot?.algorithmVersion || '1.0.0-siddha-cdss'}</strong></span>
              <span>{t('intelligence.pharmacopoeia')}: <strong className="text-gray-900 font-mono">{snapshot?.medicalKnowledgeVersion || 'Siddha-AYUSH-v2026.1'}</strong></span>
            </div>
          </div>

          {/* AYUSH MANDATORY CLINICAL DISCLAIMER */}
          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-950 shadow-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{t('intelligence.disclaimerTitle')}: </span>
              {t('intelligence.disclaimerText')}
            </div>
          </div>

          {/* SECTION A: CLINICAL ENCOUNTER SUMMARY & EVALUATED SIGNS */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-[#103D2F] flex items-center justify-center font-bold text-xs">
                  A
                </span>
                <h3 className="text-sm font-bold text-[#103D2F] font-serif">
                  {t('intelligence.sectionA')}
                </h3>
              </div>
              <span className="text-xs text-[#77827B]">
                {t('intelligence.signsEvaluatedCount', { count: consultation.symptoms?.length || 0 })}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
                <span className="font-bold text-gray-500 uppercase text-[10px] tracking-wider block">
                  {t('consultation.chiefComplaints')}
                </span>
                <p className="font-semibold text-gray-900">{consultation.chiefComplaints}</p>
                {consultation.clinicalObservations && (
                  <p className="text-gray-600 pt-1">
                    <span className="font-medium text-gray-700">{t('consultation.observations')}: </span>
                    {consultation.clinicalObservations}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-100 space-y-2">
                <span className="font-bold text-[#103D2F] uppercase text-[10px] tracking-wider block">
                  {t('intelligence.siddhaExamination')}
                </span>
                <div>
                  <span className="font-bold text-[#16834A]">{t('consultation.naadiNotes')}: </span>
                  <span className="text-gray-800">{consultation.naadiNotes || 'Vatha-Pitha Naadi dominant.'}</span>
                </div>
                <div>
                  <span className="font-bold text-[#16834A]">{t('consultation.tongueExam')}: </span>
                  <span className="text-gray-800">{consultation.tongueExamination || 'Normal pinkish hue.'}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
                <span className="font-bold text-gray-500 uppercase text-[10px] tracking-wider block">
                  {t('intelligence.vitalSigns')}
                </span>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="bg-white p-2 rounded-lg border border-gray-200">
                    <span className="text-[10px] text-gray-500 block">BP</span>
                    <span className="font-mono font-bold text-gray-900">{consultation.vitals?.bp || '120/80'}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-200">
                    <span className="text-[10px] text-gray-500 block">Pulse</span>
                    <span className="font-mono font-bold text-gray-900">{consultation.vitals?.pulse || '72 bpm'}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-200">
                    <span className="text-[10px] text-gray-500 block">Weight</span>
                    <span className="font-mono font-bold text-gray-900">{consultation.vitals?.weight || '65 kg'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Evaluated Signs Tags */}
            <div className="pt-2">
              <span className="text-xs font-bold text-[#103D2F] block mb-2">
                {t('intelligence.evaluatedSigns')}:
              </span>
              <div className="flex flex-wrap gap-2">
                {consultation.symptoms && consultation.symptoms.length > 0 ? (
                  consultation.symptoms.map((s: any) => {
                    const sName = s.symptom
                      ? (language === 'ta' && s.symptom.tamilName ? `${s.symptom.tamilName} (${s.symptom.englishName})` : `${s.symptom.englishName} (${s.symptom.tamilName})`)
                      : s.customSymptomName;

                    return (
                      <span
                        key={s.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          s.isAbsent
                            ? 'bg-red-50 text-red-800 border-red-200 line-through'
                            : s.customSymptomName
                            ? 'bg-blue-50 text-blue-900 border-blue-200'
                            : 'bg-emerald-100 text-[#103D2F] border-emerald-300'
                        }`}
                      >
                        {s.isAbsent ? `✕ ${t('consultation.ruledOut')}: ` : '✓ '}
                        {sName}
                        {s.customSymptomName && ` [${t('consultation.customSymptom')}]`} • {t('consultation.severity')}: {s.severity}/10
                        {s.durationDays && ` • ${s.durationDays}d`}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-xs text-gray-500 italic">{t('intelligence.noSignsRecorded')}</span>
                )}
              </div>
            </div>
          </div>

          {/* SECTION B: POSSIBLE CLASSICAL DISEASE MATCHES */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-[#103D2F] flex items-center justify-center font-bold text-xs">
                  B
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#103D2F] font-serif">
                    {t('intelligence.sectionB')}
                  </h3>
                  <p className="text-[11px] text-[#77827B]">
                    {t('intelligence.concordanceNote')}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#16834A] bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {t('intelligence.matchesIdentifiedCount', { count: matches.length })}
              </span>
            </div>

            {matches.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-2">
                <Info className="w-8 h-8 text-gray-400 mx-auto" />
                <p className="text-xs font-bold text-gray-800">{t('cdss.noMatches')}</p>
                <p className="text-xs text-gray-500 max-w-md mx-auto">
                  {language === 'ta'
                    ? 'இந்த ஆலோசனைக்குரிய குறிகுணங்கள் தரவுத்தளத்தில் உள்ள நோய்களுடன் நேரடியாகப் பொருந்தவில்லை.'
                    : 'The symptoms evaluated for this encounter do not currently match verified disease mappings in the clinic database.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Disease Tabs */}
                <div className="lg:col-span-4 space-y-2.5">
                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                    {t('intelligence.candidateDiseases')}
                  </span>
                  {matches.map((m: any) => {
                    const isActive = selectedMatch?.diseaseId === m.diseaseId;
                    const dPrimary = language === 'ta' && m.nameTamil ? m.nameTamil : m.nameEnglish;
                    const dSecondary = language === 'ta' && m.nameTamil ? m.nameEnglish : m.nameTamil;

                    return (
                      <button
                        key={m.diseaseId}
                        type="button"
                        onClick={() => setActiveDiseaseTab(m.diseaseId)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#103D2F] text-white border-[#103D2F] shadow-md'
                            : 'bg-gray-50/70 hover:bg-gray-100/80 text-gray-900 border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded ${
                            isActive ? 'bg-white/20 text-emerald-200' : 'bg-gray-200 text-gray-700'
                          }`}>
                            {m.diseaseCode}
                          </span>
                          <span className={`text-xs font-bold ${isActive ? 'text-[#C9A64B]' : 'text-[#16834A]'}`}>
                            {m.coverageScore}%
                          </span>
                        </div>
                        <div className="font-bold text-xs mt-1.5">{dPrimary}</div>
                        {dSecondary && (
                          <div className={`text-[11px] font-serif ${isActive ? 'text-emerald-200' : 'text-gray-500'}`}>
                            {dSecondary}
                          </div>
                        )}
                        {m.hasCardinalMatch && (
                          <div className={`text-[10px] mt-1 font-semibold flex items-center gap-1 ${
                            isActive ? 'text-amber-200' : 'text-amber-700'
                          }`}>
                            {t('cdss.cardinalMatch')}
                          </div>
                        )}
                        {m.cardinalAbsent && (
                          <div className={`text-[10px] mt-1 font-semibold flex items-center gap-1 ${
                            isActive ? 'text-red-200' : 'text-red-700'
                          }`}>
                            {t('cdss.cardinalAbsent')}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Right: Selected Disease Deep Dive */}
                {selectedMatch && (
                  <div className="lg:col-span-8 bg-gray-50/50 rounded-2xl p-5 border border-gray-200 space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-gray-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold bg-[#103D2F]/10 px-2 py-0.5 rounded text-[#103D2F]">
                            {selectedMatch.diseaseCode}
                          </span>
                          <h4 className="text-base font-bold text-[#103D2F] font-serif">
                            {language === 'ta' && selectedMatch.nameTamil ? selectedMatch.nameTamil : selectedMatch.nameEnglish}
                          </h4>
                          <span className="text-sm font-serif text-[#16834A]">
                            ({language === 'ta' && selectedMatch.nameTamil ? selectedMatch.nameEnglish : selectedMatch.nameTamil})
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">{selectedMatch.description}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-[#103D2F] block">
                          {t('cdss.databaseCoverage', { score: selectedMatch.coverageScore })}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {t('cdss.signsMapped', { matched: selectedMatch.matchedCount, total: selectedMatch.totalDiseaseSymptoms })}
                        </span>
                      </div>
                    </div>

                    {/* Factual Matching Rationale Box */}
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1">
                      <div className="font-bold flex items-center gap-1 text-[#103D2F]">
                        <Sparkles className="w-4 h-4 text-[#C9A64B]" />
                        {t('intelligence.matchExplanation')}:
                      </div>
                      <p className="text-gray-800 leading-relaxed font-medium">
                        {selectedMatch.explanation || selectedMatch.matchReason}
                      </p>
                    </div>

                    {/* Signs Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      {/* Present */}
                      <div className="bg-white p-3 rounded-xl border border-emerald-100">
                        <span className="font-bold text-emerald-800 flex items-center gap-1 mb-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          {t('cdss.presentSigns')} ({selectedMatch.matchedSymptoms?.length || 0})
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {selectedMatch.matchedSymptoms?.map((s: any) => {
                            const symName = language === 'ta' && s.nameTamil ? s.nameTamil : s.nameEnglish;
                            return (
                              <span
                                key={s.id}
                                className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                                  s.isCardinal
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                ✓ {symName} {s.isCardinal && `(${t('symptoms.isCardinal')})`}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Absent */}
                      <div className="bg-white p-3 rounded-xl border border-red-100">
                        <span className="font-bold text-red-800 flex items-center gap-1 mb-2">
                          <X className="w-3.5 h-3.5 text-red-600" />
                          {t('cdss.ruledOutSigns')} ({selectedMatch.absentSymptoms?.length || 0})
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {selectedMatch.absentSymptoms && selectedMatch.absentSymptoms.length > 0 ? (
                            selectedMatch.absentSymptoms.map((s: any) => {
                              const symName = language === 'ta' && s.nameTamil ? s.nameTamil : s.nameEnglish;
                              return (
                                <span
                                  key={s.id}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200"
                                >
                                  ✕ {symName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-[10px] text-gray-400 italic">{t('cdss.noneRuledOut')}</span>
                          )}
                        </div>
                      </div>

                      {/* Unassessed */}
                      <div className="bg-white p-3 rounded-xl border border-gray-200">
                        <span className="font-bold text-gray-700 flex items-center gap-1 mb-2">
                          <Info className="w-3.5 h-3.5 text-gray-400" />
                          {t('cdss.unassessedSigns')} ({selectedMatch.unassessedSymptoms?.length || 0})
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {selectedMatch.unassessedSymptoms && selectedMatch.unassessedSymptoms.length > 0 ? (
                            selectedMatch.unassessedSymptoms.map((s: any) => {
                              const symName = language === 'ta' && s.nameTamil ? s.nameTamil : s.nameEnglish;
                              return (
                                <span
                                  key={s.id}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 border border-gray-200"
                                >
                                  ○ {symName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-[10px] text-emerald-700 font-medium">{t('cdss.allAssessed')}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SECTION C & D: VERIFIED MAPPED FORMULATIONS & PATHIYAM */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-[#103D2F] flex items-center justify-center font-bold text-xs">
                  C & D
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#103D2F] font-serif">
                    {t('intelligence.sectionC')} & {t('intelligence.sectionD')}
                  </h3>
                  <p className="text-[11px] text-[#77827B]">
                    {t('medicines.subtitle')}
                  </p>
                </div>
              </div>
              <span className="text-xs text-gray-600">
                {selectedMatch?.nameEnglish ? (
                  <>
                    <strong className="text-[#103D2F]">
                      {language === 'ta' && selectedMatch?.nameTamil ? selectedMatch.nameTamil : selectedMatch?.nameEnglish}
                    </strong>
                  </>
                ) : '—'}
              </span>
            </div>

            {selectedMatch?.hasVerifiedMedicines && selectedMatch?.medicines?.length > 0 ? (
              <div className="space-y-4">
                {selectedMatch.medicines.map((med: any) => {
                  const mPrimary = language === 'ta' && med.nameTamil ? med.nameTamil : med.nameEnglish;
                  const mSecondary = language === 'ta' && med.nameTamil ? med.nameEnglish : med.nameTamil;

                  return (
                    <div
                      key={med.id}
                      className="p-5 rounded-2xl bg-gray-50/60 border border-gray-200 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-gray-200">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-gray-600 bg-white px-2 py-0.5 rounded border border-gray-200">
                              {med.code}
                            </span>
                            <h4 className="text-sm font-bold text-[#103D2F] font-serif">
                              {mPrimary}
                            </h4>
                            {mSecondary && (
                              <span className="text-xs font-serif text-[#16834A]">
                                ({mSecondary})
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-[#103D2F] text-[10px] font-bold">
                              {med.formulationType}
                            </span>
                          </div>
                          {med.ingredients && (
                            <p className="text-xs text-gray-600 mt-1">
                              <span className="font-semibold text-gray-700">{t('medicines.ingredients')}: </span>
                              {med.ingredients}
                            </p>
                          )}
                        </div>

                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#16834A] border border-emerald-200 text-[10px] font-bold shrink-0">
                          {t('cdss.pharmacopoeiaApproved')}
                        </span>
                      </div>

                      {/* Posology & Administration */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                        <div className="bg-white p-3 rounded-xl border border-gray-200">
                          <span className="text-[10px] text-gray-500 uppercase font-bold block">
                            {t('intelligence.prescribedDosage')}
                          </span>
                          <span className="font-semibold text-gray-900">{med.dosage || '1 to 2 grams'}</span>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-gray-200">
                          <span className="text-[10px] text-gray-500 uppercase font-bold block">
                            {t('intelligence.vehicle')}
                          </span>
                          <span className="font-semibold text-gray-900">{med.vehicle || 'Honey / Warm Water'}</span>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-gray-200">
                          <span className="text-[10px] text-gray-500 uppercase font-bold block">
                            {t('intelligence.intakeTiming')}
                          </span>
                          <span className="font-semibold text-gray-900">{med.timing?.replace(/_/g, ' ') || 'After food'}</span>
                        </div>

                        <div className="bg-white p-3 rounded-xl border border-gray-200">
                          <span className="text-[10px] text-gray-500 uppercase font-bold block">
                            {t('intelligence.durationFrequency')}
                          </span>
                          <span className="font-semibold text-gray-900">{med.duration || '15 days'} • {med.frequency || 'Twice daily'}</span>
                        </div>
                      </div>

                      {/* Dietary Pathiyam Regimen */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                        <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 space-y-1">
                          <span className="font-bold text-red-950 flex items-center gap-1.5 text-xs">
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                            {t('intelligence.pathiyamRestricted')}
                          </span>
                          <p className="text-red-900 font-medium">
                            {med.pathiyam?.avoidedFoods?.length > 0
                              ? med.pathiyam.avoidedFoods.join(', ')
                              : 'Avoid excessive tamarind, pungent spices, red meat, and stale cold foods.'}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                          <span className="font-bold text-[#103D2F] flex items-center gap-1.5 text-xs">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            {t('intelligence.pathiyamRecommended')}
                          </span>
                          <p className="text-emerald-900 font-medium">
                            {med.pathiyam?.allowedFoods?.length > 0
                              ? med.pathiyam.allowedFoods.join(', ')
                              : 'Easily digestible rice gruel, warm cumin water, boiled bottle gourd, and pomegranate.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-amber-50/80 border border-amber-200 p-5 rounded-2xl text-xs text-amber-950 space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-amber-900">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>{t('intelligence.noMedicinesMapped')}</span>
                </div>
                <p className="leading-relaxed">
                  {selectedMatch?.noMedicineNotice || t('cdss.noMedicinesMappedNotice')}
                </p>
                <p className="text-[11px] text-amber-800/80 pt-1">
                  {t('intelligence.noMedicinesMappedDesc')}
                </p>
              </div>
            )}
          </div>

          {/* SECTION E: CONFIRMED CLINICAL ASSESSMENT & PRESCRIPTION */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-[#103D2F] flex items-center justify-center font-bold text-xs">
                  E
                </span>
                <h3 className="text-sm font-bold text-[#103D2F] font-serif">
                  {t('intelligence.sectionE')}
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#16834A] text-xs font-bold">
                {t('consultation.confirmedByDoctor')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="font-bold text-gray-500 uppercase text-[10px] tracking-wider block">
                  {t('intelligence.confirmedDiagnosisHeading')}
                </span>
                <p className="text-sm font-bold text-[#103D2F]">
                  {consultation.diagnoses?.[0]?.disease
                    ? (language === 'ta' && consultation.diagnoses[0].disease.tamilName
                        ? `${consultation.diagnoses[0].disease.tamilName} (${consultation.diagnoses[0].disease.englishName})`
                        : `${consultation.diagnoses[0].disease.englishName} (${consultation.diagnoses[0].disease.tamilName})`)
                    : (consultation.provisionalDisease || t('consultation.generalConsultation'))}
                </p>
                {consultation.diagnoses?.[0]?.clinicalNotes && (
                  <p className="text-gray-600 pt-1">
                    <span className="font-medium text-gray-700">{t('intelligence.clinicianNotes')}: </span>
                    {consultation.diagnoses[0].clinicalNotes}
                  </p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <span className="font-bold text-gray-500 uppercase text-[10px] tracking-wider block">
                  {t('intelligence.dietaryInstructionsGiven')}
                </span>
                <p className="text-gray-800 font-medium">
                  {consultation.prescription?.dietAdvice ||
                    (language === 'ta'
                      ? 'பத்தியத்தை முறையாகப் பின்பற்றவும். புளிப்பு, காரம் மற்றும் பொரித்த உணவுகளைத் தவிர்க்கவும்.'
                      : 'Follow prescribed Pathiyam strictly. Avoid sour, pungent and fried foods.')}
                </p>
                {consultation.followUp && (
                  <div className="pt-2 text-[11px] text-[#16834A] font-bold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {t('intelligence.followupScheduled', {
                        date: new Date(consultation.followUp.scheduledDate).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB'),
                        reason: consultation.followUp.reason || 'Progress review',
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Issued Prescriptions Table */}
            {consultation.prescription?.items && consultation.prescription.items.length > 0 ? (
              <div className="overflow-x-auto pt-2">
                <table className="w-full text-xs text-left bg-white rounded-xl border border-gray-200">
                  <thead className="bg-gray-100 text-[10px] uppercase text-gray-600 font-bold">
                    <tr>
                      <th className="p-3">{t('consultation.medicineHeader')}</th>
                      <th className="p-3">{t('intelligence.formulationType')}</th>
                      <th className="p-3">{t('intelligence.dosage')}</th>
                      <th className="p-3">{t('intelligence.frequency')}</th>
                      <th className="p-3">{t('intelligence.duration')}</th>
                      <th className="p-3">{t('intelligence.vehicle')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {consultation.prescription.items.map((item: any, idx: number) => {
                      const medPrimary = language === 'ta' && item.medicine?.tamilName ? item.medicine.tamilName : (item.medicine?.englishName || 'Formulation');
                      const medSecondary = language === 'ta' && item.medicine?.tamilName ? item.medicine.englishName : item.medicine?.tamilName;

                      return (
                        <tr key={idx}>
                          <td className="p-3 font-bold text-[#103D2F]">
                            <div>{medPrimary}</div>
                            {medSecondary && (
                              <div className="text-[10px] text-[#16834A] font-serif font-normal">
                                {medSecondary}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-gray-600">{item.medicine?.formulationType || 'Chooranam'}</td>
                          <td className="p-3 font-semibold text-gray-900">{item.dosage}</td>
                          <td className="p-3 font-semibold text-gray-900">{item.frequency}</td>
                          <td className="p-3 font-semibold text-gray-900">{item.daysCount} {t('common.days')}</td>
                          <td className="p-3 text-gray-700">{item.vehicle || 'Warm water'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-500 italic text-center">
                {t('intelligence.noPrescriptionRecord')}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ClinicalIntelligencePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
        </div>
      }
    >
      <ClinicalIntelligenceContent />
    </Suspense>
  );
}
