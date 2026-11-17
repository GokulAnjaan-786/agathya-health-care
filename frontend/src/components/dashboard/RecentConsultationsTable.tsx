'use client';

import React from 'react';
import Link from 'next/link';
import { ClipboardList, Eye, Inbox } from 'lucide-react';
import { useTranslation } from '@/i18n/LanguageContext';

interface ConsultationItem {
  id: string;
  patientId: string;
  patientName: string;
  age: number;
  gender: string;
  condition: string;
  treatmentStatus: string;
  date: string;
}

interface RecentConsultationsProps {
  items?: ConsultationItem[];
  loading?: boolean;
}

export function RecentConsultationsTable({ items, loading }: RecentConsultationsProps) {
  const { t, isTamil } = useTranslation();
  const consultations = items && items.length > 0 ? items : [];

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

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-50 text-[#16834A]">
            <ClipboardList className="w-4 h-4" />
          </div>
          <h3 className={`text-sm font-bold text-[#19251F] ${isTamil ? 'font-tamil' : ''}`}>
            {t('dashboard.recentConsultations')}
          </h3>
        </div>

        <Link
          href="/consultations"
          className={`text-xs font-semibold text-[#16834A] hover:underline ${isTamil ? 'font-tamil' : ''}`}
        >
          {t('dashboard.viewAll')}
        </Link>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-gray-400 gap-2">
            <div className="w-5 h-5 border-2 border-[#16834A] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">{t('common.loading')}</span>
          </div>
        ) : consultations.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4">
            <Inbox className="w-8 h-8 text-gray-300 mb-2" />
            <p className="text-xs font-semibold text-gray-700">{t('dashboard.noRecentConsultations')}</p>
            <p className="text-[11px] text-gray-400 mt-1">
              {t('common.noRecords')}
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                <th className="py-2.5 px-3">{t('patients.patientCode')}</th>
                <th className="py-2.5 px-3">{t('patients.name')}</th>
                <th className="py-2.5 px-3">{t('patients.age')} / {t('patients.gender')}</th>
                <th className="py-2.5 px-3">{t('patients.currentCondition')}</th>
                <th className="py-2.5 px-3">{t('common.status')}</th>
                <th className="py-2.5 px-3">{t('common.date')}</th>
                <th className="py-2.5 px-3 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-xs">
              {consultations.map((row) => (
                <tr key={row.id} className="hover:bg-emerald-50/30 transition-colors">
                  {/* ID with avatar pill */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#103D2F]/10 text-[#103D2F] font-bold text-[10px] flex items-center justify-center">
                        {row.patientName.charAt(0)}
                      </div>
                      <span className="font-mono font-bold text-[#16834A]">
                        {row.patientId}
                      </span>
                    </div>
                  </td>

                  {/* Name */}
                  <td className="py-3 px-3 font-semibold text-[#19251F]">
                    {row.patientName}
                  </td>

                  {/* Age / Gender */}
                  <td className="py-3 px-3 text-[#77827B]">
                    {row.age} {t('common.yrs')} / {row.gender}
                  </td>

                  {/* Condition */}
                  <td className="py-3 px-3 text-[#19251F] font-medium">
                    {row.condition}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-3">
                    {renderStatusBadge(row.treatmentStatus)}
                  </td>

                  {/* Date */}
                  <td className="py-3 px-3 text-[#77827B] font-mono text-[11px]">
                    {row.date}
                  </td>

                  {/* View Details Link */}
                  <td className="py-3 px-3 text-right">
                    <Link
                      href={`/consultations/${row.id}`}
                      className="inline-flex items-center justify-center p-1.5 rounded-lg text-gray-400 hover:text-[#16834A] hover:bg-[#E8F3E9] transition-colors"
                      title={t('common.view')}
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
