'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Pill, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import MedicineFormWizard from '@/components/medicines/MedicineFormWizard';
import { ApiClient } from '@/lib/api';

function EditMedicineContent() {
  const routeParams = useParams();
  const medicineId = routeParams?.id as string;

  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [medicine, setMedicine] = useState<any>(null);

  useEffect(() => {
    if (!medicineId) return;
    const fetchMedicine = async () => {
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
    fetchMedicine();
  }, [medicineId]);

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

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div
        className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        <Topbar
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed(!collapsed)}
        />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Link
                href={`/medical-database/medicines/${medicineId}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103D2F]/70 hover:text-[#103D2F] bg-white border border-[#103D2F]/15 px-3 py-1.5 rounded-lg shadow-sm hover:bg-[#F7F5EF] transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Details
              </Link>
              <span className="text-xs text-[#103D2F]/40">/</span>
              <span className="text-xs font-semibold text-[#103D2F]">
                Edit: {medicine?.nameEnglish || medicine?.englishName || 'Medicine'}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl p-12 border border-[#103D2F]/10 text-center flex flex-col items-center justify-center">
              <Loader2 className="w-8 h-8 text-[#16834A] animate-spin mb-3" />
              <p className="text-sm font-medium text-[#103D2F]">Loading medicine formulation data...</p>
            </div>
          ) : error || !medicine ? (
            <div className="bg-white rounded-2xl p-10 border border-red-200 text-center flex flex-col items-center justify-center">
              <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
              <h3 className="text-lg font-bold text-red-800 mb-1">Unable to Load Medicine</h3>
              <p className="text-xs text-red-600 mb-4">{error || 'Medicine record not found'}</p>
              <Link
                href="/medical-database/medicines"
                className="px-4 py-2 bg-[#103D2F] text-white text-xs font-medium rounded-lg hover:bg-[#103D2F]/90 transition"
              >
                Return to Medicines List
              </Link>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#103D2F] to-[#16834A] flex items-center justify-center text-white shadow-md">
                    <Pill className="w-5 h-5 text-[#C9A64B]" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-serif font-bold text-[#103D2F]">
                      Edit: {medicine.nameEnglish || medicine.englishName} ({medicine.nameTamil || medicine.tamilName})
                    </h1>
                    <p className="text-xs text-[#103D2F]/70">
                      Formulation: <span className="font-semibold text-[#103D2F]">{medicine.formulationType}</span> • ID: <span className="font-mono">{medicine.id.slice(0, 8)}...</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Wizard with initialData */}
              <MedicineFormWizard initialData={medicine} isEdit={true} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function EditMedicinePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#16834A]" />
        </div>
      }
    >
      <EditMedicineContent />
    </Suspense>
  );
}
