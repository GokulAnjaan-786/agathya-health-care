'use client';

import React from 'react';
import Link from 'next/link';
import { UserPlus, Stethoscope, Mic, Search, Zap } from 'lucide-react';
import { useTranslation } from '@/i18n/LanguageContext';

export function QuickActions({
  onRegisterPatient,
  onNewConsultation,
  onSearch,
}: {
  onRegisterPatient?: () => void;
  onNewConsultation?: () => void;
  onSearch?: () => void;
}) {
  const { t, isTamil } = useTranslation();

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex flex-col justify-between w-full">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
        <h3 className={`text-sm font-bold text-[#19251F] ${isTamil ? 'font-tamil' : ''}`}>
          {t('dashboard.quickActions')}
        </h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* Register Patient (Forest Green Solid) */}
        <Link
          href="/patients?new=true"
          onClick={onRegisterPatient}
          className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-[#103D2F] text-white hover:bg-[#092C23] transition-all shadow-sm group text-center"
        >
          <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
            <UserPlus className="w-5 h-5 text-white" />
          </div>
          <span className={`text-xs font-semibold leading-tight ${isTamil ? 'font-tamil text-[11px]' : ''}`}>
            {t('dashboard.newPatient')}
          </span>
        </Link>

        {/* New Consultation */}
        <Link
          href="/consultations?new=true"
          onClick={onNewConsultation}
          className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-white border border-[#E6E9E3] text-[#103D2F] hover:bg-emerald-50/70 hover:border-emerald-300 transition-all shadow-sm group text-center"
        >
          <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
            <Stethoscope className="w-5 h-5 text-[#16834A]" />
          </div>
          <span className={`text-xs font-semibold leading-tight ${isTamil ? 'font-tamil text-[11px]' : ''}`}>
            {t('dashboard.startConsultation')}
          </span>
        </Link>

        {/* Search Medicines */}
        <Link
          href="/medical-database/medicines"
          onClick={onSearch}
          className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-white border border-[#E6E9E3] text-[#103D2F] hover:bg-teal-50/70 hover:border-teal-300 transition-all shadow-sm group text-center"
        >
          <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
            <Search className="w-5 h-5 text-teal-600" />
          </div>
          <span className={`text-xs font-semibold leading-tight ${isTamil ? 'font-tamil text-[11px]' : ''}`}>
            {t('dashboard.searchMedicines')}
          </span>
        </Link>

        {/* Schedule Follow-up */}
        <Link
          href="/follow-ups"
          className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-white border border-[#E6E9E3] text-[#103D2F] hover:bg-amber-50/70 hover:border-amber-300 transition-all shadow-sm group text-center"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
            <Zap className="w-5 h-5 text-amber-600" />
          </div>
          <span className={`text-xs font-semibold leading-tight ${isTamil ? 'font-tamil text-[11px]' : ''}`}>
            {t('dashboard.scheduleFollowup')}
          </span>
        </Link>
      </div>
    </div>
  );
}
