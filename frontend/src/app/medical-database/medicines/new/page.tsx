'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Pill, ArrowLeft, Sparkles } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import MedicineFormWizard from '@/components/medicines/MedicineFormWizard';

export default function NewMedicinePage() {
  const [collapsed, setCollapsed] = useState(false);

  // Auto-collapse sidebar on tablet/mobile screens for optimal workspace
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
      {/* Dark Forest Green Sidebar (Fixed w-64 / w-20) */}
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Main Content Area: Offset by sidebar width (ml-64 on desktop, ml-20 when collapsed) */}
      <div
        className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Topbar: Fixed top-0 right-0 with left-64 / left-20 */}
        <Topbar
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed(!collapsed)}
        />

        {/* Main Canvas Container: mt-20 ensures clear separation below fixed Topbar */}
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
              <span className="text-xs font-semibold text-[#103D2F]">Add New Medicine</span>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#103D2F]/80 bg-white px-3.5 py-1.5 rounded-full border border-[#103D2F]/15 shadow-sm self-start sm:self-auto">
              <Sparkles className="w-3.5 h-3.5 text-[#C9A64B]" />
              Siddha Pharmacopoeia Formulary Entry
            </div>
          </div>

          {/* Page Header */}
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#103D2F] to-[#16834A] flex items-center justify-center text-white shadow-md shrink-0">
              <Pill className="w-6 h-6 text-[#C9A64B]" />
            </div>
            <div>
              <h1 className="text-2xl font-serif font-bold text-[#103D2F]">
                Add Siddha Formulation
              </h1>
              <p className="text-xs text-[#77827B] mt-0.5">
                Record classical or proprietary Siddha medicines with multi-disease mapping, dietary pathiyam, and clinical administration rules.
              </p>
            </div>
          </div>

          {/* Form Wizard Component */}
          <MedicineFormWizard isEdit={false} />
        </main>
      </div>
    </div>
  );
}
