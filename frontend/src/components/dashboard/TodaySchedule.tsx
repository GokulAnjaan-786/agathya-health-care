'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, CheckCircle2, Clock, CalendarX2 } from 'lucide-react';
import { useTranslation } from '@/i18n/LanguageContext';

interface ScheduleItem {
  id: string;
  time: string;
  patientName: string;
  type: string;
  condition: string;
  status: string;
  accentColor?: string;
}

interface TodayScheduleProps {
  items?: ScheduleItem[];
  loading?: boolean;
}

export function TodaySchedule({ items, loading }: TodayScheduleProps) {
  const { t, isTamil } = useTranslation();
  const schedule = items && items.length > 0 ? items : [];

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-50 text-[#16834A]">
            <Calendar className="w-4 h-4" />
          </div>
          <h3 className={`text-sm font-bold text-[#19251F] ${isTamil ? 'font-tamil' : ''}`}>
            {t('dashboard.todaySchedule')}
          </h3>
        </div>

        <Link
          href="/follow-ups"
          className={`text-xs font-semibold text-[#16834A] hover:underline ${isTamil ? 'font-tamil' : ''}`}
        >
          {t('dashboard.viewAll')}
        </Link>
      </div>

      {/* Schedule Items List or Empty State */}
      <div className="flex-1 flex flex-col justify-center">
        {loading ? (
          <div className="py-8 flex flex-col items-center justify-center text-gray-400 gap-2">
            <div className="w-5 h-5 border-2 border-[#16834A] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">{t('common.loading')}</span>
          </div>
        ) : schedule.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center px-4">
            <CalendarX2 className="w-8 h-8 text-gray-300 mb-2" />
            <p className="text-xs font-semibold text-gray-700">{t('dashboard.todaySchedule')}</p>
            <p className="text-[11px] text-gray-400 mt-1 max-w-[200px]">
              {t('common.noRecords')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {schedule.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100"
              >
                <div className="p-2 rounded-lg bg-emerald-50 text-[#16834A] shrink-0 font-mono text-xs font-semibold mt-0.5">
                  {item.time}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#19251F] truncate">{item.patientName}</p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {item.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#77827B] truncate mt-0.5">{item.condition}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
