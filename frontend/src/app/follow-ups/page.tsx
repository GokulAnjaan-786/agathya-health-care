'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Clock,
  Plus,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

export default function FollowUpsPage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState<any[]>([]);

  // Review modal
  const [selectedFollowUp, setSelectedFollowUp] = useState<any>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [recoveryPercentage, setRecoveryPercentage] = useState(75);
  const [patientCondition, setPatientCondition] = useState('UNDER_TREATMENT');
  const [updating, setUpdating] = useState(false);

  // New follow-up modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newPatientId, setNewPatientId] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newReason, setNewReason] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const fetchFollowUps = async () => {
    setLoading(true);
    try {
      const [fRes, pRes] = await Promise.all([
        ApiClient.followUps.list({ limit: 50 }),
        ApiClient.patients.list({ limit: 100 }),
      ]);
      setFollowUps(fRes.data || []);
      setPatients(pRes.data || []);
      if (pRes.data && pRes.data.length > 0) {
        setNewPatientId(pRes.data[0].id);
      }
    } catch (e) {
      console.error('Failed to fetch follow-ups:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const handleCompleteReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowUp) return;
    setUpdating(true);
    try {
      await ApiClient.followUps.updateStatus(selectedFollowUp.id, {
        status: 'COMPLETED',
        reviewNotes,
        recoveryPercentage,
        patientCondition,
      });
      setSelectedFollowUp(null);
      setReviewNotes('');
      fetchFollowUps();
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    } finally {
      setUpdating(false);
    }
  };

  const handleScheduleNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientId || !newDate) {
      alert(language === 'ta' ? 'நோயாளி மற்றும் தேதியைத் தேர்ந்தெடுக்கவும்' : 'Please select patient and date');
      return;
    }
    setScheduling(true);
    try {
      await ApiClient.followUps.create({
        patientId: newPatientId,
        scheduledDate: new Date(newDate).toISOString(),
        reason: newReason || 'Routine clinical assessment',
        priority: 'NORMAL',
      });
      setShowScheduleModal(false);
      setNewReason('');
      fetchFollowUps();
    } catch (err: any) {
      alert(`Scheduling failed: ${err.message}`);
    } finally {
      setScheduling(false);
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
                <Clock className="w-6 h-6 text-[#16834A]" />
                <span>{t('followUps.title')}</span>
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('followUps.subtitle')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('dashboard.scheduleFollowup')}</span>
            </button>
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 text-center text-[#77827B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                <p className="text-xs">{t('followUps.loadingSchedule')}</p>
              </div>
            ) : followUps.length === 0 ? (
              <div className="p-12 text-center text-[#77827B]">
                <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-bold">{t('followUps.noFollowupsScheduled')}</p>
                <p className="text-xs mt-1">{t('followUps.noFollowupsDesc')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">{t('patients.patientCode')}</th>
                      <th className="py-3 px-4">{t('patients.name')}</th>
                      <th className="py-3 px-4">{t('followUps.scheduledDate')}</th>
                      <th className="py-3 px-4">{t('followUps.priority')}</th>
                      <th className="py-3 px-4">{t('followUps.reason')}</th>
                      <th className="py-3 px-4">{t('common.status')}</th>
                      <th className="py-3 px-4 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {followUps.map((fu) => (
                      <tr key={fu.id} className="hover:bg-emerald-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">
                          {fu.patient?.patientCode}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#19251F]">
                          <Link href={`/patients/${fu.patient?.id}`} className="hover:text-[#16834A]">
                            {fu.patient?.fullName}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          {new Date(fu.scheduledDate).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              fu.priority === 'HIGH' || fu.priority === 'URGENT'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {fu.priority === 'HIGH' || fu.priority === 'URGENT' ? t('followUps.urgent') : t('followUps.normal')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#103D2F] font-medium max-w-xs truncate" title={fu.reason}>
                          {fu.reason || 'General review'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              fu.status === 'COMPLETED'
                                ? 'bg-[#E8F3E9] text-[#16834A]'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {fu.status === 'COMPLETED' ? t('followUps.completed') : t('followUps.scheduled')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {fu.status !== 'COMPLETED' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFollowUp(fu);
                                setReviewNotes(fu.reviewNotes || '');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#16834A] text-white hover:bg-[#103D2F] text-xs font-bold transition-colors cursor-pointer"
                            >
                              {t('followUps.recordProgress')}
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#16834A] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> {t('followUps.reviewed')}
                            </span>
                          )}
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

      {/* Record Progress & Review Modal */}
      {selectedFollowUp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-gray-200 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <div>
                <h3 className="text-base font-bold text-[#103D2F] font-serif">{t('followUps.recordProgress')}</h3>
                <p className="text-xs text-[#77827B]">
                  {t('followUps.patient')}: {selectedFollowUp.patient?.fullName} ({selectedFollowUp.patient?.patientCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFollowUp(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('followUps.recoveryPercentage')}: {recoveryPercentage}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={recoveryPercentage}
                  onChange={(e) => setRecoveryPercentage(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('followUps.treatmentStatus')}</label>
                <select
                  value={patientCondition}
                  onChange={(e) => setPatientCondition(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs font-semibold"
                >
                  <option value="UNDER_TREATMENT">{t('patients.underTreatment')}</option>
                  <option value="RECOVERED">{t('patients.recovered')}</option>
                  <option value="FOLLOW_UP">{t('patients.followUp')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('followUps.doctorReviewNotes')}</label>
                <textarea
                  rows={4}
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="e.g. Significant relief in joint stiffness. Tenderness reduced from grade 3 to grade 1. Advised to continue Amukkara Chooranam with milk for another 15 days."
                  className="w-full p-3 border rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSelectedFollowUp(null)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-gray-700 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2 bg-[#103D2F] text-white rounded-xl text-xs font-bold hover:bg-[#092C23] cursor-pointer"
                >
                  {updating ? t('common.submitting') : t('followUps.markCompletedAndSave')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule New Follow-up Modal */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-gray-200 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <h3 className="text-base font-bold text-[#103D2F] font-serif">{t('followUps.scheduleFollowupModal')}</h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleNew} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('consultation.selectPatient')} *</label>
                <select
                  value={newPatientId}
                  onChange={(e) => setNewPatientId(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs font-semibold"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.patientCode} - {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('followUps.scheduledDate')} *</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full p-2.5 border rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">{t('followUps.reasonForFollowup')}</label>
                <input
                  type="text"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="e.g. 14-day decoction response assessment"
                  className="w-full p-2.5 border rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 border rounded-xl text-xs font-bold text-gray-700 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="px-5 py-2 bg-[#103D2F] text-white rounded-xl text-xs font-bold hover:bg-[#092C23] cursor-pointer"
                >
                  {scheduling ? t('common.submitting') : t('followUps.confirmSchedule')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
