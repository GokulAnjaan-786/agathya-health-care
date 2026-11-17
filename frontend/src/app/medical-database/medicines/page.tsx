'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Pill,
  Search,
  Plus,
  Filter,
  CheckCircle2,
  Clock,
  Archive,
  FileEdit,
  Eye,
  Check,
  ChevronRight,
  Loader2,
  Users,
  Activity,
  ChevronLeft,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

const formulationTypes = [
  'All Types',
  'Chooranam (Herbal Powder)',
  'Kudineer (Decoction)',
  'Thailam (Medicated Oil)',
  'Mathirai (Pill / Tablet)',
  'Parpam (White Calx)',
  'Chendooram (Red Oxide Calx)',
  'Lehyam (Herbal Jam / Confection)',
  'Ney (Medicated Ghee)',
  'Ennai (Medicated Oil)',
  'Manapagu (Syrup)',
  'Karpam Tablet',
];

export default function MedicinesManagementPage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    total: 0,
    verified: 0,
    pending: 0,
    draft: 0,
    archived: 0,
    prescribedMedicines: 0,
    totalPrescribedPatients: 0,
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormulation, setSelectedFormulation] = useState('All Types');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<any>({ total: 0, totalPages: 1 });
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Auto-collapse on tablet / mobile screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const [listRes, statsRes] = await Promise.all([
        ApiClient.medicines.list({
          query: searchQuery,
          formulationType: selectedFormulation !== 'All Types' ? selectedFormulation : undefined,
          status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          page,
          limit: 12,
        }),
        ApiClient.medicines.stats(),
      ]);

      setMedicines(listRes.data || []);
      setMeta(listRes.meta || { total: 0, totalPages: 1 });
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to fetch medicines:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, [searchQuery, selectedFormulation, selectedStatus, page]);

  const handleQuickApprove = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to approve and verify '${name}' for clinical recommendations?`)) {
      return;
    }
    setActionLoading(id);
    try {
      await ApiClient.medicines.verify(id, {
        status: 'VERIFIED',
        reviewNotes: 'Practitioner validated against classical formulary standards.',
      });
      await fetchMedicines();
    } catch (err: any) {
      alert(`Approval error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleArchive = async (id: string, name: string) => {
    if (!confirm(`Archive '${name}'? It will be hidden from new clinical recommendations.`)) {
      return;
    }
    setActionLoading(id);
    try {
      await ApiClient.medicines.archive(id);
      await fetchMedicines();
    } catch (err: any) {
      alert(`Archival error: ${err.message}`);
    } finally {
      setActionLoading(null);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            {t('common.verified')}
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3 h-3 text-amber-600" />
            {t('common.pending')}
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-300">
            <FileEdit className="w-3 h-3 text-gray-500" />
            Draft
          </span>
        );
      case 'ARCHIVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-300">
            <Archive className="w-3 h-3 text-rose-600" />
            {t('common.archived')}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      {/* Dark Forest Green Sidebar */}
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Header & CTA */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2.5 font-serif">
                <Pill className="w-7 h-7 text-[#16834A]" />
                <span>{t('medicines.title')}</span>
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('medicines.subtitle')}
              </p>
            </div>

            <Link
              href="/medical-database/medicines/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16834A] text-white text-xs font-semibold hover:bg-[#103D2F] transition-all shadow-md shadow-emerald-950/10 group cursor-pointer"
            >
              <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
              <span>{t('medicines.addNewMedicine')}</span>
            </Link>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Card 1: Total Medicines */}
            <button
              type="button"
              onClick={() => { setSelectedStatus('ALL'); setPage(1); }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedStatus === 'ALL'
                  ? 'bg-white border-[#16834A] shadow-md ring-2 ring-[#16834A]/20'
                  : 'bg-white border-[#E6E9E3] hover:border-gray-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{t('medicines.totalMedicines')}</span>
                <Pill className="w-4 h-4 text-[#103D2F]/60" />
              </div>
              <span className="text-2xl font-extrabold text-[#19251F] block">{stats.total}</span>
              <span className="text-[10px] text-gray-500 mt-1 block">Full classical formulary</span>
            </button>

            {/* Card 2: Verified Medicines */}
            <button
              type="button"
              onClick={() => { setSelectedStatus('VERIFIED'); setPage(1); }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedStatus === 'VERIFIED'
                  ? 'bg-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20'
                  : 'bg-white border-[#E6E9E3] hover:border-gray-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">{t('medicines.verifiedMedicines')}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <span className="text-2xl font-extrabold text-emerald-800 block">{stats.verified}</span>
              <span className="text-[10px] text-emerald-600 font-medium mt-1 block">Active in CDSS & Rx</span>
            </button>

            {/* Card 3: Pending Approval */}
            <button
              type="button"
              onClick={() => { setSelectedStatus('PENDING'); setPage(1); }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedStatus === 'PENDING'
                  ? 'bg-white border-amber-600 shadow-md ring-2 ring-amber-500/20'
                  : 'bg-white border-[#E6E9E3] hover:border-gray-300 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">{t('medicines.pendingMedicines')}</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <span className="text-2xl font-extrabold text-amber-800 block">{stats.pending}</span>
              <span className="text-[10px] text-amber-600 font-medium mt-1 block">Requires doctor verification</span>
            </button>

            {/* Card 4: Medicines Prescribed to Patients */}
            <div className="p-4 rounded-2xl border bg-white border-[#E6E9E3] shadow-sm text-left">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">{t('medicines.prescribedMedicines')}</span>
                <Users className="w-4 h-4 text-indigo-600" />
              </div>
              <span className="text-2xl font-extrabold text-indigo-900 block">{stats.prescribedMedicines || 0}</span>
              <span className="text-[10px] text-indigo-600 font-medium mt-1 block">
                Prescribed across {stats.totalPrescribedPatients || 0} patients
              </span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E9E3] shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                placeholder={t('medicines.searchPlaceholder')}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A] transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-gray-500" />
                <span className="text-xs text-gray-600 font-medium">{t('medicines.formulationType')}:</span>
              </div>
              <select
                value={selectedFormulation}
                onChange={(e) => { setSelectedFormulation(e.target.value); setPage(1); }}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 focus:outline-none focus:border-[#16834A]"
              >
                {formulationTypes.map((formType) => (
                  <option key={formType} value={formType}>
                    {formType === 'All Types' ? t('medicines.allTypes') : formType}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 ml-2">
                {['ALL', 'VERIFIED', 'PENDING', 'DRAFT', 'ARCHIVED'].map((st) => {
                  const label = st === 'ALL' ? t('common.all') : st === 'VERIFIED' ? t('common.verified') : st === 'PENDING' ? t('common.pending') : st === 'ARCHIVED' ? t('common.archived') : 'Draft';
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => { setSelectedStatus(st); setPage(1); }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        selectedStatus === st
                          ? 'bg-[#103D2F] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Medicine List Table */}
          <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-gray-400 gap-3">
                <Loader2 className="w-8 h-8 text-[#16834A] animate-spin" />
                <span className="text-xs font-medium">{t('common.loading')}</span>
              </div>
            ) : medicines.length === 0 ? (
              <div className="py-20 text-center text-gray-400 px-4">
                <Pill className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p className="text-sm font-bold text-gray-700">{t('common.noRecords')}</p>
                <Link
                  href="/medical-database/medicines/new"
                  className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-[#16834A] text-white text-xs font-semibold hover:bg-[#103D2F] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('medicines.addNewMedicine')}</span>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-100 bg-[#FBFBFA] text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3.5 px-4">{t('medicines.title')}</th>
                      <th className="py-3.5 px-4">{t('medicines.formulationType')}</th>
                      <th className="py-3.5 px-4 text-center">{t('diseases.mappedSymptomsCount')}</th>
                      <th className="py-3.5 px-4 text-center">{t('diseases.mappedMedicinesCount')}</th>
                      <th className="py-3.5 px-4 text-center">{t('medicines.prescribedMedicines')}</th>
                      <th className="py-3.5 px-4">{t('common.status')}</th>
                      <th className="py-3.5 px-4">{t('common.date')}</th>
                      <th className="py-3.5 px-4 text-right">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {medicines.map((med) => {
                      const primaryName = language === 'ta' && (med.nameTamil || med.tamilName) ? (med.nameTamil || med.tamilName) : (med.nameEnglish || med.englishName);
                      const secondaryName = language === 'ta' && (med.nameTamil || med.tamilName) ? (med.nameEnglish || med.englishName) : (med.nameTamil || med.tamilName);

                      return (
                        <tr key={med.id} className="hover:bg-emerald-50/30 transition-colors group">
                          {/* 1. Medicine Name (English & Tamil + Code) */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-[10px] font-bold text-[#16834A] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50">
                                {med.code}
                              </span>
                            </div>
                            <Link
                              href={`/medical-database/medicines/${med.id}`}
                              className="font-bold text-gray-900 group-hover:text-[#16834A] transition-colors block text-sm"
                            >
                              {primaryName}
                            </Link>
                            {secondaryName && (
                              <span className="text-xs text-[#16834A] font-serif block mt-0.5">
                                {secondaryName}
                              </span>
                            )}
                          </td>

                          {/* 2. Formulation Type */}
                          <td className="py-3.5 px-4 align-top font-medium text-gray-700">
                            <span className="inline-block bg-[#103D2F]/5 text-[#103D2F] px-2.5 py-1 rounded-lg text-xs font-semibold border border-[#103D2F]/10">
                              {med.formulationType}
                            </span>
                          </td>

                          {/* 3. Number of Mapped Diseases */}
                          <td className="py-3.5 px-4 align-top text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                med.mappedDiseasesCount > 0
                                  ? 'bg-amber-50 text-amber-900 border border-amber-200'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {med.mappedDiseasesCount}
                            </span>
                          </td>

                          {/* 4. Number of Mapped Symptoms */}
                          <td className="py-3.5 px-4 align-top text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                med.mappedSymptomsCount > 0
                                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              <Activity className="w-3 h-3 text-emerald-600" />
                              {med.mappedSymptomsCount}
                            </span>
                          </td>

                          {/* 5. Number of Patients Prescribed This Medicine */}
                          <td className="py-3.5 px-4 align-top text-center">
                            <Link
                              href={`/medical-database/medicines/${med.id}#patients`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition hover:underline ${
                                med.prescribedPatientsCount > 0
                                  ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 hover:bg-indigo-100'
                                  : 'bg-gray-100 text-gray-400'
                              }`}
                            >
                              <Users className="w-3 h-3 text-indigo-600" />
                              <span>{med.prescribedPatientsCount || 0}</span>
                            </Link>
                          </td>

                          {/* 6. Verification Status */}
                          <td className="py-3.5 px-4 align-top">
                            {renderStatusBadge(med.verificationStatus)}
                          </td>

                          {/* 7. Last Updated Date */}
                          <td className="py-3.5 px-4 align-top text-gray-500 text-xs">
                            {med.updatedAt ? new Date(med.updatedAt).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                          </td>

                          {/* 8. Actions */}
                          <td className="py-3.5 px-4 align-top text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/medical-database/medicines/${med.id}`}
                                className="p-1.5 text-gray-500 hover:text-[#16834A] hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title={t('medicines.viewMonograph')}
                              >
                                <Eye className="w-4 h-4" />
                              </Link>

                              <Link
                                href={`/medical-database/medicines/${med.id}/edit`}
                                className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                title={t('medicines.editMedicine')}
                              >
                                <FileEdit className="w-4 h-4" />
                              </Link>

                              {med.verificationStatus !== 'VERIFIED' && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickApprove(med.id, med.nameEnglish || med.englishName)}
                                  disabled={actionLoading === med.id}
                                  className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                  title={t('common.confirm')}
                                >
                                  {actionLoading === med.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Check className="w-4 h-4" />
                                  )}
                                </button>
                              )}

                              {med.verificationStatus !== 'ARCHIVED' && (
                                <button
                                  type="button"
                                  onClick={() => handleArchive(med.id, med.nameEnglish || med.englishName)}
                                  disabled={actionLoading === med.id}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                  title={t('common.delete')}
                                >
                                  <Archive className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {meta.totalPages > 1 && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>
                  {meta.page} / {meta.totalPages} ({meta.total})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={meta.page <= 1}
                    className="p-1.5 border rounded-lg hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-semibold text-gray-800 px-2">{meta.page}</span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                    disabled={meta.page >= meta.totalPages}
                    className="p-1.5 border rounded-lg hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
