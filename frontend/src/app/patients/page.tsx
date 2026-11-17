'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Plus,
  Filter,
  Eye,
  Stethoscope,
  X,
  Loader2,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

export default function PatientsPage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New patient form state
  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '1990-01-01',
    gender: 'MALE',
    phone: '',
    email: '',
    address: '',
    bloodGroup: 'O+',
    currentCondition: '',
    allergen: '',
    reaction: '',
    conditionName: '',
    additionalNotes: '',
  });

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await ApiClient.patients.list({
        query: searchQuery || undefined,
        status: statusFilter || undefined,
        limit: 50,
      });
      setPatients(res.data || []);
    } catch (e) {
      console.error('Failed to fetch patients:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPatients();
  };

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await ApiClient.patients.create({
        fullName: formData.fullName,
        dateOfBirth: new Date(formData.dateOfBirth).toISOString(),
        gender: formData.gender,
        phone: formData.phone,
        email: formData.email || undefined,
        address: formData.address || undefined,
        bloodGroup: formData.bloodGroup || undefined,
        currentCondition: formData.currentCondition || undefined,
        additionalNotes: formData.additionalNotes || undefined,
        allergies: formData.allergen
          ? [{ allergen: formData.allergen, reaction: formData.reaction, severity: 'MODERATE' }]
          : undefined,
        medicalHistory: formData.conditionName
          ? [{ conditionName: formData.conditionName, diagnosisYear: 2023 }]
          : undefined,
      });
      setShowModal(false);
      setFormData({
        fullName: '',
        dateOfBirth: '1990-01-01',
        gender: 'MALE',
        phone: '',
        email: '',
        address: '',
        bloodGroup: 'O+',
        currentCondition: '',
        allergen: '',
        reaction: '',
        conditionName: '',
        additionalNotes: '',
      });
      fetchPatients();
    } catch (err: any) {
      alert(`Registration failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_TREATMENT':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#E8F3E9] text-[#16834A] border border-[#16834A]/20">
            {t('patients.underTreatment')}
          </span>
        );
      case 'FOLLOW_UP':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
            {t('patients.followUp')}
          </span>
        );
      case 'RECOVERED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            {t('patients.recovered')}
          </span>
        );
      case 'NEW':
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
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

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] font-serif">
                {t('patients.title')}
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('patients.subtitle')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('patients.registerPatient')}</span>
            </button>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E9E3] shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <form onSubmit={handleSearch} className="relative w-full md:w-96">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-800/60">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('patients.searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-gray-50/60 border border-[#E6E9E3] rounded-xl text-xs font-medium text-[#19251F] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
              />
            </form>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <span className="text-xs font-medium text-[#77827B]">{t('patients.statusFilter')}:</span>
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-gray-50/60 border border-[#E6E9E3] rounded-xl text-xs font-semibold text-[#19251F] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30"
              >
                <option value="">{t('common.all')}</option>
                <option value="UNDER_TREATMENT">{t('patients.underTreatment')}</option>
                <option value="FOLLOW_UP">{t('patients.followUp')}</option>
                <option value="RECOVERED">{t('patients.recovered')}</option>
                <option value="NEW">{t('patients.newStatus')}</option>
              </select>
            </div>
          </div>

          {/* Patient Table */}
          <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
            {loading ? (
              <div className="p-12 flex flex-col items-center justify-center text-[#77827B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mb-2" />
                <p className="text-xs font-medium">{t('patients.loading')}</p>
              </div>
            ) : patients.length === 0 ? (
              <div className="p-12 text-center text-[#77827B]">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-gray-700">{t('patients.noPatientsFound')}</h4>
                <p className="text-xs mt-1">{t('patients.noPatientsDesc')}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">{t('patients.patientCode')}</th>
                      <th className="py-3 px-4">{t('patients.name')}</th>
                      <th className="py-3 px-4">{t('patients.age')} / {t('patients.gender')}</th>
                      <th className="py-3 px-4">{t('patients.phone')}</th>
                      <th className="py-3 px-4">{t('patients.currentCondition')}</th>
                      <th className="py-3 px-4">{t('common.status')}</th>
                      <th className="py-3 px-4">{t('patients.bloodGroup')}</th>
                      <th className="py-3 px-4 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {patients.map((p) => (
                      <tr key={p.id} className="hover:bg-emerald-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-medium text-[#103D2F]">
                          <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-100">
                            {p.patientCode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#19251F]">
                          <Link href={`/patients/${p.id}`} className="hover:text-[#16834A]">
                            {p.fullName}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          {p.age} {t('common.yrs')} / {formatGender(p.gender)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#77827B]">
                          {p.phone}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#103D2F]">
                          {p.currentCondition || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          {renderStatusBadge(p.treatmentStatus)}
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          <span className="px-2 py-0.5 rounded bg-gray-100 font-mono text-[10px] font-semibold">
                            {p.bloodGroup || '—'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/patients/${p.id}`}
                              className="p-1.5 rounded-lg text-[#16834A] hover:bg-emerald-100 transition-colors"
                              title={t('patients.viewRecord')}
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <Link
                              href={`/consultations?patientId=${p.id}&new=true`}
                              className="p-1.5 rounded-lg text-[#103D2F] hover:bg-emerald-100 transition-colors"
                              title={t('patients.startConsultation')}
                            >
                              <Stethoscope className="w-4 h-4" />
                            </Link>
                          </div>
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

      {/* Registration Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-[#E6E9E3] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <div>
                <h3 className="text-lg font-bold text-[#103D2F] font-serif">{t('patients.modalTitle')}</h3>
                <p className="text-xs text-[#77827B]">{t('patients.modalSubtitle')}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterPatient} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.name')} *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Anandhi Sundaram"
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.dob')} *</label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.gender')} *</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  >
                    <option value="MALE">{t('patients.male')}</option>
                    <option value="FEMALE">{t('patients.female')}</option>
                    <option value="OTHER">{t('patients.other')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.phone')} *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98400 12345"
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.email')}</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="patient@example.com"
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.bloodGroup')}</label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  >
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.address')}</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, City, Postal Code"
                  className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.currentCondition')}</label>
                <input
                  type="text"
                  value={formData.currentCondition}
                  onChange={(e) => setFormData({ ...formData, currentCondition: e.target.value })}
                  placeholder="e.g. Lumbar stiffness, Chronic Sinusitis"
                  className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.allergies')}</label>
                  <input
                    type="text"
                    value={formData.allergen}
                    onChange={(e) => setFormData({ ...formData, allergen: e.target.value })}
                    placeholder="e.g. Sulphur Parpams, Dust, Pollen"
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('patients.reaction')}</label>
                  <input
                    type="text"
                    value={formData.reaction}
                    onChange={(e) => setFormData({ ...formData, reaction: e.target.value })}
                    placeholder="e.g. Urticaria, Erythema"
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md disabled:opacity-70 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{t('patients.saveAndGenerateId')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
