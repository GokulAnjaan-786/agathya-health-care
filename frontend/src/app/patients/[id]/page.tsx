'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  User,
  ArrowLeft,
  Calendar,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  Stethoscope,
  Pill,
  Loader2,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

function PatientDetailContent() {
  const { t, language } = useTranslation();
  const routeParams = useParams();
  const patientId = routeParams?.id as string;

  const [collapsed, setCollapsed] = useState(false);
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'consultations' | 'prescriptions' | 'history'>('overview');

  useEffect(() => {
    if (!patientId) return;
    const fetchPatient = async () => {
      try {
        const data = await ApiClient.patients.get(patientId);
        setPatient(data);
      } catch (err) {
        console.error('Failed to load patient record:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [patientId]);

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_TREATMENT':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#16834A] text-xs font-bold">
            {t('patients.underTreatment')}
          </span>
        );
      case 'FOLLOW_UP':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-xs font-bold border border-sky-200">
            {t('patients.followUp')}
          </span>
        );
      case 'RECOVERED':
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
            {t('patients.recovered')}
          </span>
        );
      case 'NEW':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-200">
            {t('patients.newStatus')}
          </span>
        );
    }
  };

  const formatGender = (gender: string) => {
    if (gender === 'MALE') return t('patients.male');
    if (gender === 'FEMALE') return t('patients.female');
    return t('patients.other');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex flex-col items-center justify-center p-4">
        <h2 className="text-lg font-bold text-gray-800">{t('patients.notFound')}</h2>
        <Link href="/patients" className="mt-4 px-4 py-2 bg-[#103D2F] text-white rounded-xl text-xs font-bold">
          {t('patients.backToDirectory')}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Back Navigation */}
          <div>
            <Link
              href="/patients"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16834A] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('patients.backToDirectory')}</span>
            </Link>
          </div>

          {/* Patient Card Banner */}
          <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-[#103D2F] text-amber-200 font-serif text-2xl font-bold flex items-center justify-center border-2 border-emerald-600/30 shadow">
                {patient.fullName.charAt(0)}
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-[#19251F] font-serif">{patient.fullName}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#103D2F] border border-emerald-200 font-mono text-xs font-bold">
                    {patient.patientCode}
                  </span>
                  {renderStatusBadge(patient.treatmentStatus)}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#77827B] mt-2">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-gray-400" />
                    {patient.age} {t('common.yrs')} • {formatGender(patient.gender)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    {patient.phone}
                  </span>
                  {patient.email && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-gray-400" />
                      {patient.email}
                    </span>
                  )}
                  {patient.bloodGroup && (
                    <span className="px-2 py-0.5 rounded bg-gray-100 font-mono text-[11px] font-bold text-gray-700">
                      {t('patients.bloodGroup')}: {patient.bloodGroup}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <Link
                href={`/consultations?patientId=${patient.id}&new=true`}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all w-full md:w-auto"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{t('patients.startConsultationForPatient')}</span>
              </Link>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-[#E6E9E3] pb-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-colors shrink-0 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              {t('patients.overviewTab')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('consultations')}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-colors shrink-0 cursor-pointer ${
                activeTab === 'consultations'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              {t('patients.consultationsTab')} ({patient.consultations?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('prescriptions')}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-colors shrink-0 cursor-pointer ${
                activeTab === 'prescriptions'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              {t('patients.prescriptionsTab')} ({patient.prescriptions?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-colors shrink-0 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              {t('patients.historyTab')}
            </button>
          </div>

          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-[#E6E9E3] shadow-sm">
                  <h3 className="text-sm font-bold text-[#103D2F] mb-3">{t('patients.currentCondition')}</h3>
                  <p className="text-sm text-[#19251F] font-semibold bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
                    {patient.currentCondition || '—'}
                  </p>

                  <div className="mt-4">
                    <h4 className="text-xs font-bold text-[#77827B] uppercase tracking-wider mb-2">
                      {t('patients.recentNotes')}
                    </h4>
                    {patient.consultations && patient.consultations.length > 0 ? (
                      <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
                        <p className="text-xs text-[#19251F]">
                          <span className="font-bold">{t('consultation.chiefComplaints')}:</span>{' '}
                          {patient.consultations[0].chiefComplaints}
                        </p>
                        {patient.consultations[0].naadiNotes && (
                          <p className="text-xs text-[#19251F]">
                            <span className="font-bold text-[#103D2F]">{t('consultation.naadiNotes')}:</span>{' '}
                            {patient.consultations[0].naadiNotes}
                          </p>
                        )}
                        {patient.consultations[0].clinicalObservations && (
                          <p className="text-xs text-[#77827B]">
                            <span className="font-bold">{t('consultation.observations')}:</span>{' '}
                            {patient.consultations[0].clinicalObservations}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 italic">{t('patients.noPreviousNotes')}</p>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-[#E6E9E3] shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-[#103D2F]">{t('patients.activeFormulations')}</h3>
                    <Pill className="w-4 h-4 text-[#16834A]" />
                  </div>

                  {patient.prescriptions && patient.prescriptions.length > 0 ? (
                    <div className="space-y-3">
                      {patient.prescriptions[0].items?.map((item: any) => {
                        const medName = language === 'ta' && item.medicine?.tamilName
                          ? `${item.medicine.tamilName} (${item.medicine.englishName})`
                          : `${item.medicine?.englishName}${item.medicine?.tamilName ? ` (${item.medicine.tamilName})` : ''}`;

                        return (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-100 flex items-center justify-between"
                          >
                            <div>
                              <span className="text-xs font-bold text-[#103D2F] block">
                                {medName}
                              </span>
                              <span className="text-[11px] text-[#77827B]">
                                {t('intelligence.dosage')}: {item.dosage} • {t('intelligence.frequency')}: {item.frequency} • {t('intelligence.vehicle')}: {item.vehicle}
                              </span>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-[10px] font-bold text-[#16834A]">
                              {item.daysCount} {t('common.days')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">{t('patients.noActivePrescriptions')}</p>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm">
                  <div className="flex items-center gap-2 mb-3 text-rose-700">
                    <AlertTriangle className="w-4 h-4" />
                    <h3 className="text-sm font-bold">{t('patients.allergies')}</h3>
                  </div>

                  {patient.allergies && patient.allergies.length > 0 ? (
                    <div className="space-y-2">
                      {patient.allergies.map((a: any) => (
                        <div key={a.id} className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                          <span className="text-xs font-bold text-rose-900 block">{a.allergen}</span>
                          <span className="text-[11px] text-rose-700">{t('patients.reaction')}: {a.reaction || 'Hypersensitivity'}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500">{t('patients.noAllergies')}</p>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm space-y-3">
                  <h3 className="text-sm font-bold text-[#103D2F]">{t('patients.patientDetails')}</h3>
                  <div className="text-xs space-y-2 text-[#19251F]">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                      <span>{patient.address || t('patients.addressNotProvided')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{t('patients.dob')}: {new Date(patient.dateOfBirth).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Consultations */}
          {activeTab === 'consultations' && (
            <div className="bg-white rounded-2xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#103D2F]">{t('patients.consultationHistory')}</h3>
              {patient.consultations?.map((c: any) => {
                const disease = c.diagnoses?.[0]?.disease;
                const diseaseLabel = disease
                  ? (language === 'ta' && disease.tamilName ? `${disease.tamilName} (${disease.englishName})` : `${disease.englishName} (${disease.tamilName})`)
                  : null;

                return (
                  <div key={c.id} className="p-4 rounded-xl border border-gray-100 hover:border-emerald-200 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-[#103D2F]">{c.consultationNumber}</span>
                      <span className="text-xs text-[#77827B]">
                        {new Date(c.consultationDate).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-gray-800">
                      <span className="font-bold">{t('consultation.chiefComplaints')}:</span> {c.chiefComplaints}
                    </p>
                    {diseaseLabel && (
                      <p className="text-xs text-emerald-800 mt-1">
                        <span className="font-bold">{t('consultation.diagnosisCol')}:</span> {diseaseLabel}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 3: Prescriptions */}
          {activeTab === 'prescriptions' && (
            <div className="bg-white rounded-2xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#103D2F]">{t('patients.prescriptionRecords')}</h3>
              {patient.prescriptions?.map((p: any) => (
                <div key={p.id} className="p-4 rounded-xl border border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#103D2F]">{p.prescriptionNumber}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#16834A] text-xs font-bold">
                      {p.status}
                    </span>
                  </div>
                  <div className="space-y-1.5 pl-2 border-l-2 border-emerald-300">
                    {p.items?.map((item: any) => {
                      const medName = language === 'ta' && item.medicine?.tamilName
                        ? `${item.medicine.tamilName} (${item.medicine.englishName})`
                        : (item.medicine?.englishName || 'Formulation');

                      return (
                        <div key={item.id} className="text-xs">
                          <span className="font-bold text-[#19251F]">{medName}</span>: {item.dosage}, {item.frequency} with {item.vehicle} ({item.daysCount} {t('common.days')})
                        </div>
                      );
                    })}
                  </div>
                  {p.dietAdvice && (
                    <p className="text-xs text-[#77827B] italic">
                      <span className="font-bold not-italic text-amber-800">{t('cdss.pathiyamRegimen')}:</span> {p.dietAdvice}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Tab 4: Allergies & History */}
          {activeTab === 'history' && (
            <div className="bg-white rounded-2xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#103D2F]">{t('patients.preExistingConditions')}</h3>
              <div className="space-y-3">
                {patient.medicalHistory?.map((m: any) => (
                  <div key={m.id} className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800">{m.conditionName}</span>
                    <span className="text-[11px] text-gray-500">Since {m.diagnosisYear || 'Past Year'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function PatientDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
        </div>
      }
    >
      <PatientDetailContent />
    </Suspense>
  );
}
