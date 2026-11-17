'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Printer,
  X,
  Loader2,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { branding } from '@/config/branding';
import { useTranslation } from '@/i18n/LanguageContext';

export default function PrescriptionsPage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRx, setSelectedRx] = useState<any>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const res = await ApiClient.prescriptions.list({ limit: 50 });
        setPrescriptions(res.data || []);
      } catch (e) {
        console.error('Failed to load prescriptions:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPrescriptions();
  }, []);

  const openPreview = async (rxId: string) => {
    try {
      const fullRx = await ApiClient.prescriptions.get(rxId);
      setSelectedRx(fullRx);
      setShowPrintModal(true);
    } catch (e) {
      alert('Failed to load prescription details');
    }
  };

  const handlePrint = () => {
    window.print();
  };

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
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2 font-serif">
                <FileText className="w-6 h-6 text-[#16834A]" />
                <span>{t('prescriptions.title')}</span>
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('prescriptions.subtitle')}
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-[#77827B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                <p className="text-xs">{t('common.loading')}</p>
              </div>
            ) : prescriptions.length === 0 ? (
              <div className="p-12 text-center text-[#77827B]">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-bold">{t('prescriptions.noPrescriptions')}</p>
                <p className="text-xs mt-1">{t('prescriptions.noPrescriptionsDesc')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">{t('prescriptions.rxNumber')}</th>
                      <th className="py-3 px-4">{t('prescriptions.patientName')}</th>
                      <th className="py-3 px-4">{t('prescriptions.doctorName')}</th>
                      <th className="py-3 px-4">{t('prescriptions.itemsCount')}</th>
                      <th className="py-3 px-4">{t('prescriptions.prescribedDate')}</th>
                      <th className="py-3 px-4">{t('common.status')}</th>
                      <th className="py-3 px-4 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {prescriptions.map((rx) => (
                      <tr key={rx.id} className="hover:bg-emerald-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">
                          {rx.prescriptionNumber}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#19251F]">
                          {rx.patient?.fullName}
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          {rx.doctor?.fullName || 'Dr. Rajan'}
                        </td>
                        <td className="py-3.5 px-4 text-[#103D2F]">
                          <span className="font-semibold">
                            {rx.items?.length || 0} {t('nav.medicines')}
                          </span>
                          <span className="text-[11px] text-gray-500 block truncate max-w-xs">
                            {rx.items?.map((i: any) =>
                              language === 'ta' && i.medicine?.tamilName
                                ? i.medicine.tamilName
                                : i.medicine?.englishName
                            ).join(', ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          {new Date(rx.createdAt).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E8F3E9] text-[#16834A] border border-[#16834A]/20">
                            {rx.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openPreview(rx.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-[#103D2F] hover:bg-emerald-100 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#16834A]" />
                            <span>{t('prescriptions.viewPrintPdf')}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Printable / PDF Prescription Modal */}
      {showPrintModal && selectedRx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-10 max-w-3xl w-full border border-gray-200 shadow-2xl max-h-[95vh] overflow-y-auto print:p-0 print:border-none print:shadow-none">
            {/* Modal Actions */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6 print:hidden">
              <span className="text-xs font-bold text-[#103D2F] uppercase tracking-wider font-serif">
                {t('prescriptions.modalTitle')}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#103D2F] text-white text-xs font-bold hover:bg-[#092C23] cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t('prescriptions.printPrescription')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Prescription Content */}
            <div className="space-y-6 text-[#19251F]">
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-[#103D2F] pb-4">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#103D2F] tracking-tight">
                    {branding.contact.clinicDefaultName}
                  </h1>
                  <p className="text-xs text-[#77827B] font-medium">{branding.tagline}</p>
                  <p className="text-[11px] text-gray-500 mt-1">14, Anna Salai, Guindy, Chennai • Tel: +91 94441 23456</p>
                  <p className="text-[10px] font-mono text-emerald-800">Reg: AYUSH-TN-2021-CL-0042</p>
                </div>

                <div className="text-right">
                  <h2 className="text-sm font-bold text-[#103D2F]">{selectedRx.doctor?.fullName || 'Dr. Rajan'}</h2>
                  <p className="text-xs text-[#77827B]">{selectedRx.doctor?.qualification || 'B.S.M.S., M.D (Siddha)'}</p>
                  <p className="text-[11px] text-gray-500">Reg No: {selectedRx.doctor?.registrationNumber || 'TN-SID-2018-8421'}</p>
                </div>
              </div>

              {/* Patient Meta Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100 text-xs">
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase">{t('patients.name')}</span>
                  <span className="font-bold text-[#103D2F]">{selectedRx.patient?.fullName}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase">{t('patients.age')} / {t('patients.gender')}</span>
                  <span className="font-medium">{selectedRx.patient?.age} {t('common.yrs')} / {formatGender(selectedRx.patient?.gender)}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase">{t('patients.patientCode')}</span>
                  <span className="font-mono font-bold text-emerald-800">{selectedRx.patient?.patientCode}</span>
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase">{t('common.date')}</span>
                  <span className="font-medium">
                    {new Date(selectedRx.createdAt).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>

              {/* Diagnosis */}
              {selectedRx.consultation?.diagnoses?.[0] && (
                <div className="text-xs">
                  <span className="font-bold text-gray-700">{t('prescriptions.clinicalDiagnosis')}: </span>
                  <span className="font-bold text-[#103D2F]">
                    {language === 'ta' && selectedRx.consultation.diagnoses[0].disease?.tamilName
                      ? `${selectedRx.consultation.diagnoses[0].disease.tamilName} (${selectedRx.consultation.diagnoses[0].disease.englishName})`
                      : `${selectedRx.consultation.diagnoses[0].disease?.englishName} (${selectedRx.consultation.diagnoses[0].disease?.tamilName})`}
                  </span>
                </div>
              )}

              {/* Prescription Items (Rx) */}
              <div>
                <div className="text-base font-serif font-bold text-[#103D2F] mb-2 flex items-center gap-1.5">
                  <span>{t('prescriptions.rxSymbol')}</span>
                  <span className="text-xs font-sans tracking-wide uppercase text-gray-600">{t('prescriptions.prescribedFormulations')}</span>
                </div>

                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#103D2F]/5 text-[#103D2F] font-bold text-[10px] uppercase tracking-wider border-b border-gray-200">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">{t('consultation.medicineHeader')}</th>
                        <th className="p-3">{t('consultation.dosageHeader')}</th>
                        <th className="p-3">{t('consultation.frequencyHeader')}</th>
                        <th className="p-3">{t('intelligence.duration')}</th>
                        <th className="p-3">{t('consultation.vehicleHeader')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selectedRx.items?.map((item: any, idx: number) => {
                        const mPrimary = language === 'ta' && item.medicine?.tamilName ? item.medicine.tamilName : item.medicine?.englishName;
                        const mSecondary = language === 'ta' && item.medicine?.tamilName ? item.medicine.englishName : item.medicine?.tamilName;

                        return (
                          <tr key={item.id}>
                            <td className="p-3 font-mono text-gray-500">{idx + 1}</td>
                            <td className="p-3 font-bold text-[#103D2F]">
                              {mPrimary}
                              {mSecondary && (
                                <span className="block text-[11px] font-normal text-emerald-800 font-serif">
                                  {mSecondary}
                                </span>
                              )}
                            </td>
                            <td className="p-3">{item.dosage}</td>
                            <td className="p-3 font-mono">{item.frequency}</td>
                            <td className="p-3">{item.daysCount} {t('common.days')}</td>
                            <td className="p-3 text-[#16834A] font-medium">{item.vehicle}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dietary Advice & Pathiyam */}
              {selectedRx.dietAdvice && (
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs">
                  <h4 className="font-bold text-amber-900 mb-1">{t('prescriptions.pathiyamDietaryAdvice')}:</h4>
                  <p className="text-amber-800 leading-relaxed">{selectedRx.dietAdvice}</p>
                </div>
              )}

              {/* Doctor Signature Stamp */}
              <div className="pt-10 flex justify-between items-end border-t border-gray-100">
                <div className="text-[10px] text-gray-400">
                  {t('prescriptions.disclaimer')}
                </div>

                <div className="text-center">
                  <div className="w-40 border-b border-gray-400 mb-1 pb-4">
                    <span className="font-serif italic text-sm text-gray-700">{selectedRx.doctor?.fullName || 'Dr. Rajan'}</span>
                  </div>
                  <span className="text-[11px] font-bold text-[#103D2F] block">{t('prescriptions.authorizedPhysician')}</span>
                  <span className="text-[10px] text-gray-500">{t('prescriptions.sealAndSignature')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
