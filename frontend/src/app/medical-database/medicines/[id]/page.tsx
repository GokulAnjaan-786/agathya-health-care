'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Pill,
  ArrowLeft,
  Edit3,
  CheckCircle2,
  Clock,
  Archive,
  BookOpen,
  Activity,
  Utensils,
  ShieldAlert,
  Calendar,
  History,
  AlertCircle,
  Loader2,
  ChevronRight,
  Info,
  Check,
  X,
  User,
  ExternalLink,
  Sparkles,
  Users,
  FileText,
  ChevronLeft,
  Stethoscope,
  HeartPulse,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';

function MedicineDetailContent() {
  const routeParams = useParams();
  const router = useRouter();
  const medicineId = routeParams?.id as string;

  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [medicine, setMedicine] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Active section tab
  const [activeTab, setActiveTab] = useState<'MONOGRAPH' | 'PATHIYAM' | 'DOSAGE' | 'PATIENTS'>('MONOGRAPH');

  // Patients Prescribed This Medicine state
  const [prescribedLoading, setPrescribedLoading] = useState(false);
  const [prescribedData, setPrescribedData] = useState<any[]>([]);
  const [prescribedMeta, setPrescribedMeta] = useState<any>({ total: 0, page: 1, totalPages: 1 });
  const [prescribedPage, setPrescribedPage] = useState(1);

  // Approval modal state
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState('');

  // Auto-collapse sidebar on tablet/mobile screens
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

  // Check URL hash on load
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#patients') {
      setActiveTab('PATIENTS');
    }
  }, []);

  const fetchMedicine = async () => {
    if (!medicineId) return;
    try {
      setLoading(true);
      const data = await ApiClient.medicines.get(medicineId);
      setMedicine(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load medicine monograph');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!medicineId) return;
    try {
      const histData = await ApiClient.medicines.history(medicineId);
      setHistory(histData || []);
    } catch (err) {
      console.error('Failed to load audit history', err);
    }
  };

  const fetchPrescribedPatients = async (p = 1) => {
    if (!medicineId) return;
    try {
      setPrescribedLoading(true);
      const res = await ApiClient.medicines.prescribedPatients(medicineId, { page: p, limit: 10 });
      setPrescribedData(res.data || []);
      setPrescribedMeta(res.meta || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      console.error('Failed to load prescribed patients', err);
    } finally {
      setPrescribedLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicine();
    fetchHistory();
    fetchPrescribedPatients(prescribedPage);
  }, [medicineId, prescribedPage]);

  const handleApprove = async () => {
    try {
      setActionLoading(true);
      await ApiClient.medicines.verify(medicineId, {
        status: 'VERIFIED',
        reviewNotes: verificationNotes || 'Verified according to classical Siddha pharmacopoeia standards.',
      });
      setShowApproveModal(false);
      setVerificationNotes('');
      await fetchMedicine();
      await fetchHistory();
    } catch (err: any) {
      alert(`Approval failed: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!window.confirm('Are you sure you want to archive this Siddha formulation? It will be hidden from new clinical prescriptions.')) {
      return;
    }
    try {
      setActionLoading(true);
      await ApiClient.medicines.archive(medicineId);
      await fetchMedicine();
      await fetchHistory();
    } catch (err: any) {
      alert(`Archive failed: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const renderTreatmentStatusBadge = (status: string) => {
    switch (status) {
      case 'UNDER_TREATMENT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Under Treatment
          </span>
        );
      case 'RECOVERED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
            ✓ Recovered
          </span>
        );
      case 'FOLLOW_UP':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-300">
            Follow-Up Due
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-300">
            {status || 'New'}
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
          <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />
          <main className="flex-1 mt-20 flex items-center justify-center p-8">
            <div className="text-center">
              <Loader2 className="w-10 h-10 text-[#16834A] animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium text-[#103D2F]">Loading Siddha Formulary Monograph...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (error || !medicine) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
        <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
          <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />
          <main className="flex-1 mt-20 flex items-center justify-center p-8">
            <div className="bg-white rounded-2xl p-8 border border-red-200 text-center max-w-md w-full shadow-sm">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-red-800 mb-2">Formulation Not Found</h3>
              <p className="text-xs text-red-600 mb-6">{error || 'The requested medicine could not be retrieved.'}</p>
              <Link
                href="/medical-database/medicines"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#103D2F] text-white text-xs font-semibold rounded-lg hover:bg-[#103D2F]/90 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Medicines Database
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const instruction = medicine.instructions && medicine.instructions.length > 0 ? medicine.instructions[0] : null;
  const pathiyam = medicine.pathiyam;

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

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Breadcrumb & Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5">
              <Link
                href="/medical-database/medicines"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103D2F]/80 hover:text-[#103D2F] bg-white border border-[#103D2F]/15 px-3 py-1.5 rounded-lg shadow-sm hover:bg-[#F7F5EF] transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Medicines
              </Link>
              <span className="text-xs text-[#103D2F]/40">/</span>
              <span className="text-xs font-semibold text-[#103D2F]">{medicine.nameEnglish || medicine.englishName}</span>
            </div>

            {/* Doctor Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#103D2F] bg-white border border-[#103D2F]/15 px-3 py-1.5 rounded-lg shadow-sm hover:bg-[#F7F5EF] transition"
              >
                <History className="w-3.5 h-3.5 text-[#C9A64B]" />
                Audit Trail ({history.length})
              </button>

              <Link
                href={`/medical-database/medicines/${medicine.id}/edit`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103D2F] bg-white border border-[#103D2F]/20 px-3.5 py-1.5 rounded-lg shadow-sm hover:bg-[#103D2F]/5 transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Monograph
              </Link>

              {medicine.verificationStatus !== 'VERIFIED' && (
                <button
                  type="button"
                  onClick={() => setShowApproveModal(true)}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#16834A] hover:bg-[#126b3c] px-4 py-1.5 rounded-lg shadow-sm transition disabled:opacity-50"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve & Verify
                </button>
              )}

              {medicine.verificationStatus !== 'ARCHIVED' && (
                <button
                  type="button"
                  onClick={handleArchive}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                >
                  <Archive className="w-3.5 h-3.5" />
                  Archive
                </button>
              )}
            </div>
          </div>

          {/* Hero Header Card */}
          <div className="bg-white rounded-3xl border border-[#103D2F]/10 p-6 sm:p-7 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#103D2F]/5 to-[#C9A64B]/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

            <div className="flex flex-col lg:flex-row items-start justify-between gap-6 relative z-10">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#103D2F] to-[#16834A] flex items-center justify-center text-white shadow-lg shrink-0">
                  <Pill className="w-8 h-8 text-[#C9A64B]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-[11px] font-bold text-[#16834A] bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200/60">
                      {medicine.code}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#103D2F] bg-[#103D2F]/10 px-2.5 py-0.5 rounded-full border border-[#103D2F]/10">
                      {medicine.formulationType}
                    </span>
                    {medicine.verificationStatus === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        Verified Formulation
                      </span>
                    ) : medicine.verificationStatus === 'PENDING' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300">
                        <Clock className="w-3 h-3 text-amber-700" />
                        Pending Clinical Review
                      </span>
                    ) : medicine.verificationStatus === 'DRAFT' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-300">
                        Draft Specimen
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-800 bg-rose-100 px-2.5 py-0.5 rounded-full border border-rose-300">
                        <Archive className="w-3 h-3 text-rose-700" />
                        Archived
                      </span>
                    )}
                  </div>

                  <h1 className="text-3xl font-serif font-bold text-[#103D2F] leading-tight">
                    {medicine.nameEnglish || medicine.englishName}
                  </h1>
                  <h2 className="text-xl font-serif text-[#16834A] font-medium mt-0.5">
                    {medicine.nameTamil || medicine.tamilName}
                  </h2>

                  {medicine.alternativeNames && medicine.alternativeNames.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-xs text-[#103D2F]/60 font-medium">Alternative Names:</span>
                      {medicine.alternativeNames.map((alt: string, i: number) => (
                        <span
                          key={i}
                          className="text-xs bg-[#F7F5EF] text-[#103D2F]/80 px-2.5 py-0.5 rounded-md border border-[#103D2F]/10 font-medium"
                        >
                          {alt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Source & Reference box */}
              <div className="bg-[#F7F5EF] border border-[#103D2F]/10 rounded-2xl p-4 max-w-sm w-full">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#103D2F] mb-1">
                  <BookOpen className="w-3.5 h-3.5 text-[#C9A64B]" />
                  Classical Source / Pharmacopoeia
                </div>
                <p className="text-xs text-[#103D2F]/80 italic font-serif">
                  {medicine.sourceReference || 'Siddha Formulary of India / Gunapadam'}
                </p>
                {medicine.updatedAt && (
                  <p className="text-[10px] text-[#103D2F]/60 mt-2 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#16834A]" />
                    Last Updated: {new Date(medicine.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>
            </div>

            {/* Description & Composition Preview */}
            {medicine.description && (
              <div className="mt-5 pt-4 border-t border-[#103D2F]/10 text-xs text-[#103D2F]/80 leading-relaxed">
                <span className="font-bold text-[#103D2F]">Description: </span>
                {medicine.description}
              </div>
            )}
          </div>

          {/* Audit History Drawer / Collapse */}
          {showHistory && (
            <div className="bg-white rounded-2xl border border-[#C9A64B]/30 p-5 shadow-sm animate-in fade-in duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#C9A64B]" />
                  <h3 className="text-sm font-bold text-[#103D2F]">Audit Trail & Provenance Log</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-xs text-[#103D2F]/60 hover:text-[#103D2F]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-[#103D2F]/60">No audit events recorded for this formulation.</p>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-2">
                  {history.map((h, i) => (
                    <div
                      key={h.id || i}
                      className="text-xs bg-[#F7F5EF] p-2.5 rounded-lg border border-[#103D2F]/10 flex items-start justify-between gap-4"
                    >
                      <div>
                        <span className="font-semibold text-[#103D2F]">{h.action}</span>
                        <p className="text-[#103D2F]/70 text-[11px] mt-0.5">
                          {h.details ? JSON.stringify(h.details) : 'Audit record logged'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-[#103D2F]/60">
                          {h.timestamp ? new Date(h.timestamp).toLocaleString() : '—'}
                        </span>
                        {h.doctor && (
                          <div className="text-[10px] font-medium text-[#16834A]">
                            {h.doctor.name}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Section Navigation Tabs */}
          <div className="flex items-center gap-2 border-b border-[#103D2F]/15 pb-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('MONOGRAPH')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                activeTab === 'MONOGRAPH'
                  ? 'bg-[#103D2F] text-white shadow-sm'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              <span>Monograph & Indications</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PATHIYAM')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                activeTab === 'PATHIYAM'
                  ? 'bg-[#103D2F] text-white shadow-sm'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Utensils className="w-3.5 h-3.5 text-emerald-600" />
              <span>Siddha Pathiyam Regimen</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('DOSAGE')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                activeTab === 'DOSAGE'
                  ? 'bg-[#103D2F] text-white shadow-sm'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-[#C9A64B]" />
              <span>Dosage & Administration</span>
            </button>

            <button
              type="button"
              id="patients"
              onClick={() => setActiveTab('PATIENTS')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                activeTab === 'PATIENTS'
                  ? 'bg-[#103D2F] text-white shadow-sm'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>Patients Prescribed This Medicine ({prescribedMeta.total || 0})</span>
            </button>
          </div>

          {/* TAB 1: MONOGRAPH & INDICATIONS */}
          {activeTab === 'MONOGRAPH' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Ingredients & Composition */}
                <div className="bg-white rounded-2xl border border-[#103D2F]/10 p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                    <Sparkles className="w-4 h-4 text-[#16834A]" />
                    <h3 className="text-sm font-bold text-[#103D2F]">Ingredients & Composition (சரக்குகள்)</h3>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed bg-[#F7F5EF] p-3.5 rounded-xl border border-[#103D2F]/10 whitespace-pre-line">
                    {medicine.ingredients || 'No ingredients composition recorded.'}
                  </p>
                </div>

                {/* Approved Indications & Actions */}
                <div className="bg-white rounded-2xl border border-[#103D2F]/10 p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                    <Activity className="w-4 h-4 text-[#C9A64B]" />
                    <h3 className="text-sm font-bold text-[#103D2F]">Approved Indications (குணப்படுத்தும் நோய்கள்)</h3>
                  </div>
                  <p className="text-xs text-gray-700 leading-relaxed bg-[#F7F5EF] p-3.5 rounded-xl border border-[#103D2F]/10 whitespace-pre-line">
                    {medicine.approvedIndications || 'Classical indications as per pharmacopoeia.'}
                  </p>
                </div>
              </div>

              {/* Mapped Diseases & Associated Symptoms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Mapped Diseases */}
                <div className="bg-white rounded-2xl border border-[#103D2F]/10 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-[#16834A]" />
                      <h3 className="text-sm font-bold text-[#103D2F]">Mapped Diseases ({medicine.diseaseMedicines?.length || 0})</h3>
                    </div>
                    <span className="text-[10px] text-gray-400">Classical disease indications</span>
                  </div>

                  {medicine.diseaseMedicines && medicine.diseaseMedicines.length > 0 ? (
                    <div className="space-y-2.5">
                      {medicine.diseaseMedicines.map((dm: any) => (
                        <div key={dm.id} className="bg-[#F7F5EF] border border-[#103D2F]/10 p-3 rounded-xl text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#103D2F]">{dm.disease?.englishName}</span>
                            <span className="text-[#16834A] font-serif">{dm.disease?.tamilName}</span>
                          </div>
                          {dm.indicationNotes && (
                            <p className="text-[11px] text-gray-600 mt-1 italic">
                              Clinical note: {dm.indicationNotes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic py-2">No disease indications mapped to this formulation.</p>
                  )}
                </div>

                {/* Associated Symptoms */}
                <div className="bg-white rounded-2xl border border-[#103D2F]/10 p-5 shadow-sm space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-amber-600" />
                      <h3 className="text-sm font-bold text-[#103D2F]">
                        Associated Clinical Symptoms ({medicine.associatedSymptoms?.length || 0})
                      </h3>
                    </div>
                    <span className="text-[10px] text-gray-400">Target clinical markers</span>
                  </div>

                  {medicine.associatedSymptoms && medicine.associatedSymptoms.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {medicine.associatedSymptoms.map((sym: any) => (
                        <div
                          key={sym.id}
                          className={`p-2.5 rounded-xl border text-xs ${
                            sym.isCardinal
                              ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold'
                              : 'bg-[#F7F5EF] border-[#103D2F]/10 text-gray-800'
                          }`}
                        >
                          <div>{sym.englishName}</div>
                          <div className="text-[10px] text-[#16834A] font-serif font-normal">{sym.tamilName}</div>
                          {sym.isCardinal && (
                            <span className="text-[9px] uppercase tracking-wider text-amber-700 block mt-0.5">
                              ★ Cardinal Symptom
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic py-2">No symptoms linked through mapped diseases.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SIDDHA PATHIYAM REGIMEN */}
          {activeTab === 'PATHIYAM' && (
            <div className="bg-white rounded-3xl border-2 border-[#16834A]/25 p-6 shadow-sm space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Utensils className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#103D2F]">
                    Siddha Pathiyam (Dietary & Lifestyle Regimen)
                  </h3>
                  <p className="text-xs text-[#77827B]">
                    Essential food restrictions and regimen to preserve drug bio-efficacy
                  </p>
                </div>
              </div>

              {pathiyam ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  {/* Foods to Avoid (Pathiyam Strict Restrictions) */}
                  <div className="bg-red-50/50 border border-red-200/70 p-4 rounded-2xl space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-red-900 text-sm">
                      <ShieldAlert className="w-4 h-4 text-red-600" />
                      <span>Foods to Avoid (விலக்க வேண்டிய உணவுகள்)</span>
                    </div>
                    {pathiyam.foodsToAvoid && pathiyam.foodsToAvoid.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pathiyam.foodsToAvoid.map((food: string, i: number) => (
                          <span
                            key={i}
                            className="bg-white text-red-800 font-semibold px-2.5 py-1 rounded-md border border-red-200 shadow-2xs"
                          >
                            ✕ {food}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 italic">None specified</p>
                    )}
                  </div>

                  {/* Allowed & Wholesome Foods */}
                  <div className="bg-emerald-50/50 border border-emerald-200/70 p-4 rounded-2xl space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Allowed & Wholesome Foods (ஏற்கத்தக்க உணவுகள்)</span>
                    </div>
                    {pathiyam.foodsAllowed && pathiyam.foodsAllowed.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pathiyam.foodsAllowed.map((food: string, i: number) => (
                          <span
                            key={i}
                            className="bg-white text-emerald-800 font-semibold px-2.5 py-1 rounded-md border border-emerald-200 shadow-2xs"
                          >
                            ✓ {food}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 italic">Standard wholesome diet</p>
                    )}
                  </div>

                  {/* Lifestyle Instructions */}
                  <div className="bg-[#F7F5EF] border border-[#103D2F]/10 p-4 rounded-2xl space-y-2">
                    <div className="font-bold text-[#103D2F] text-sm">
                      Lifestyle Instructions (வாழ்வியல் நெறிமுறைகள்)
                    </div>
                    {pathiyam.lifestyleInstructions && pathiyam.lifestyleInstructions.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pathiyam.lifestyleInstructions.map((life: string, i: number) => (
                          <span
                            key={i}
                            className="bg-white text-[#103D2F] px-2.5 py-1 rounded-md border border-[#103D2F]/10"
                          >
                            • {life}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 italic">Standard restful regimen</p>
                    )}
                  </div>

                  {/* Special Precautions */}
                  <div className="bg-amber-50/50 border border-amber-200/70 p-4 rounded-2xl space-y-2">
                    <div className="font-bold text-amber-900 text-sm">
                      Special Handling & Precautions (முன்னெச்சரிக்கைகள்)
                    </div>
                    {pathiyam.specialPrecautions && pathiyam.specialPrecautions.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pathiyam.specialPrecautions.map((p: string, i: number) => (
                          <span key={i} className="bg-white text-amber-900 px-2.5 py-1 rounded-md border border-amber-200">
                            ⚠ {p}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 italic">No specific handling warnings</p>
                    )}
                    {pathiyam.additionalInstructions && (
                      <p className="text-[11px] text-gray-700 italic pt-1 border-t border-amber-200">
                        {pathiyam.additionalInstructions}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-gray-400">
                  No dedicated Pathiyam rules recorded for this formulation.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DOSAGE & ADMINISTRATION */}
          {activeTab === 'DOSAGE' && (
            <div className="bg-white rounded-3xl border border-[#103D2F]/10 p-6 shadow-sm space-y-5 animate-in fade-in duration-150">
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#103D2F]">
                    Dosage & Clinical Administration (அளவு மற்றும் உட்கொள்ளும் முறை)
                  </h3>
                  <p className="text-xs text-[#77827B]">
                    Standard posology, timing relative to meals, and classical vehicle (Anupanam)
                  </p>
                </div>
              </div>

              {instruction ? (
                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#F7F5EF] p-3.5 rounded-xl border border-[#103D2F]/10">
                      <span className="text-[10px] font-bold text-[#103D2F]/60 uppercase">Standard Posology</span>
                      <p className="font-bold text-base text-[#103D2F] mt-1">
                        {instruction.prescribedDosage || `${instruction.minDose || 1} - ${instruction.maxDose || 2} ${instruction.unit || 'g'}`}
                      </p>
                    </div>

                    <div className="bg-[#F7F5EF] p-3.5 rounded-xl border border-[#103D2F]/10">
                      <span className="text-[10px] font-bold text-[#103D2F]/60 uppercase">Vehicle (Anupanam - அனுபானம்)</span>
                      <p className="font-bold text-base text-[#16834A] mt-1">
                        {instruction.anupanam || instruction.vehicle || 'Honey / Warm Water'}
                      </p>
                    </div>

                    <div className="bg-[#F7F5EF] p-3.5 rounded-xl border border-[#103D2F]/10">
                      <span className="text-[10px] font-bold text-[#103D2F]/60 uppercase">Food Timing</span>
                      <p className="font-bold text-base text-gray-800 mt-1">
                        {instruction.timing || instruction.intakeTiming?.replace('_', ' ') || 'After Food'}
                      </p>
                    </div>
                  </div>

                  {/* Daily Schedule */}
                  <div className="bg-[#F7F5EF] p-4 rounded-xl border border-[#103D2F]/10 space-y-2">
                    <span className="text-[10px] font-bold text-[#103D2F]/70 uppercase block">Daily Administration Schedule</span>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="bg-white p-3 rounded-lg border border-gray-200">
                        <span className="font-bold text-[#103D2F] block">Morning (காலை)</span>
                        <span className="text-[11px] text-[#16834A] font-medium mt-1 block">
                          {instruction.morningInstructions || '1 dose with vehicle'}
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-gray-200">
                        <span className="font-bold text-[#103D2F] block">Afternoon (மதியம்)</span>
                        <span className="text-[11px] text-[#16834A] font-medium mt-1 block">
                          {instruction.afternoonInstructions || 'None'}
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-gray-200">
                        <span className="font-bold text-[#103D2F] block">Night (இரவு)</span>
                        <span className="text-[11px] text-[#16834A] font-medium mt-1 block">
                          {instruction.nightInstructions || '1 dose before sleep'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] text-gray-600 text-center pt-2">
                      Duration: <span className="font-bold text-[#103D2F]">{instruction.treatmentDuration || '15 to 30 days'}</span> • Frequency: <span className="font-bold text-[#103D2F]">{instruction.frequency || 'Twice daily'}</span>
                    </div>
                  </div>

                  {instruction.specialInstructions && (
                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900">
                      <span className="font-bold">Administration Note: </span>
                      {instruction.specialInstructions}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-gray-400">
                  No dosage instructions recorded for this formulation.
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PATIENTS PRESCRIBED THIS MEDICINE */}
          {activeTab === 'PATIENTS' && (
            <div className="bg-white rounded-3xl border border-[#103D2F]/10 p-6 shadow-sm space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center">
                    <Users className="w-5 h-5 text-indigo-700" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#103D2F]">
                      Patients Prescribed This Medicine
                    </h3>
                    <p className="text-xs text-[#77827B]">
                      Verified clinical prescription records linking this formulation to active and past patients
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold bg-indigo-50 text-indigo-900 px-3 py-1 rounded-full border border-indigo-200">
                    {prescribedMeta.total} Total Prescription{prescribedMeta.total === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {prescribedLoading ? (
                <div className="py-16 text-center text-gray-400">
                  <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                  <p className="text-xs">Loading patient prescription records...</p>
                </div>
              ) : prescribedData.length === 0 ? (
                <div className="py-16 text-center text-gray-400 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                  <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-gray-700">No Prescriptions Recorded</p>
                  <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
                    This formulation has not been prescribed to any patients yet. It will appear here once added in a clinical consultation.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 bg-[#FBFBFA] text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                        <th className="py-3 px-4">Patient</th>
                        <th className="py-3 px-4">Consultation & Date</th>
                        <th className="py-3 px-4">Prescription Date</th>
                        <th className="py-3 px-4">Dosage & Frequency</th>
                        <th className="py-3 px-4">Duration</th>
                        <th className="py-3 px-4">Treatment Status</th>
                        <th className="py-3 px-4">Rx Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {prescribedData.map((item) => (
                        <tr key={item.prescriptionItemId} className="hover:bg-indigo-50/30 transition-colors">
                          {/* Patient Name & Code */}
                          <td className="py-3 px-4">
                            <Link
                              href={`/patients/${item.patient?.id}`}
                              className="font-bold text-[#103D2F] hover:text-[#16834A] block"
                            >
                              {item.patient?.fullName}
                            </Link>
                            <span className="font-mono text-[10px] text-gray-500 block">
                              {item.patient?.patientCode} • {item.patient?.gender?.charAt(0)} / {item.patient?.age} yrs
                            </span>
                          </td>

                          {/* Consultation No & Date */}
                          <td className="py-3 px-4">
                            <span className="font-mono font-medium text-gray-700 block">
                              {item.consultation?.consultationNumber || 'Clinical Consultation'}
                            </span>
                            <span className="text-[10px] text-gray-400 block">
                              {item.consultation?.consultationDate
                                ? new Date(item.consultation.consultationDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                                : '—'}
                            </span>
                          </td>

                          {/* Prescription Date */}
                          <td className="py-3 px-4 text-gray-600">
                            {item.prescriptionDate
                              ? new Date(item.prescriptionDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                              : '—'}
                          </td>

                          {/* Prescribed Dosage */}
                          <td className="py-3 px-4">
                            <span className="font-bold text-[#103D2F] block">{item.dosage}</span>
                            <span className="text-[10px] text-gray-500 block">{item.frequency}</span>
                            <span className="text-[10px] text-[#16834A] block">Vehicle: {item.vehicle}</span>
                          </td>

                          {/* Duration */}
                          <td className="py-3 px-4 font-semibold text-gray-800">
                            {item.daysCount} days
                          </td>

                          {/* Treatment Status */}
                          <td className="py-3 px-4">
                            {renderTreatmentStatusBadge(item.patient?.treatmentStatus)}
                          </td>

                          {/* Prescription Status */}
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {item.prescriptionStatus}
                            </span>
                          </td>

                          {/* Action to Patient Profile */}
                          <td className="py-3 px-4 text-right">
                            <Link
                              href={`/patients/${item.patient?.id}`}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-[#103D2F] shadow-2xs transition"
                            >
                              <span>Profile</span>
                              <ExternalLink className="w-3 h-3 text-gray-400" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {prescribedMeta.totalPages > 1 && (
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    Page {prescribedMeta.page} of {prescribedMeta.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPrescribedPage((p) => Math.max(1, p - 1))}
                      disabled={prescribedMeta.page <= 1}
                      className="p-1 border rounded hover:bg-gray-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-gray-800">{prescribedMeta.page}</span>
                    <button
                      type="button"
                      onClick={() => setPrescribedPage((p) => Math.min(prescribedMeta.totalPages, p + 1))}
                      disabled={prescribedMeta.page >= prescribedMeta.totalPages}
                      className="p-1 border rounded hover:bg-gray-50 disabled:opacity-40"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* APPROVE MODAL */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#103D2F]/20">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#103D2F]">Doctor Clinical Approval</h3>
                <p className="text-xs text-[#103D2F]/60">Approve monograph for clinic-wide prescription</p>
              </div>
            </div>

            <p className="text-xs text-[#103D2F]/80 mb-3">
              By verifying this formulation, you confirm that the formulation type, indications, Pathiyam restrictions, and posology match authoritative Siddha pharmacopoeial standards.
            </p>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-[#103D2F] mb-1">
                Clinical Review Notes (Optional)
              </label>
              <textarea
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                placeholder="e.g. Verified from Siddha Formulary of India Vol 1. Safe for adults."
                className="w-full h-20 text-xs p-2.5 border border-[#103D2F]/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-medium text-[#103D2F]/70 hover:text-[#103D2F] bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#16834A] hover:bg-[#126b3c] rounded-lg shadow transition disabled:opacity-50"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm & Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MedicineDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
        </div>
      }
    >
      <MedicineDetailContent />
    </Suspense>
  );
}
