'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, ChevronRight, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/i18n/LanguageContext';

interface FollowUpItem {
  id: string;
  patientId: string;
  patientName: string;
  dueDate: string;
  reason?: string;
}

interface PendingFollowupsProps {
  items?: FollowUpItem[];
  loading?: boolean;
}

export function PendingFollowupsList({ items, loading }: PendingFollowupsProps) {
  const { t, isTamil } = useTranslation();
  const followups = items && items.length > 0 ? items : [];

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
            <Bell className="w-4 h-4" />
          </div>
          <h3 className={`text-sm font-bold text-[#19251F] ${isTamil ? 'font-tamil' : ''}`}>
            {t('dashboard.pendingFollowups')}
          </h3>
        </div>

        <span className="flex h-5 min-w-[20px] px-1.5 items-center justify-center rounded-full bg-[#16834A] text-[10px] font-bold text-white">
          {loading ? '...' : followups.length}
        </span>
      </div>

      {/* Follow-up list items or Empty state */}
      <div className="flex-1 flex flex-col justify-center">
        {loading ? (
          <div className="py-8 flex flex-col items-center justify-center text-gray-400 gap-2">
            <div className="w-5 h-5 border-2 border-[#16834A] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">{t('common.loading')}</span>
          </div>
        ) : followups.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center px-4">
            <CheckCircle className="w-8 h-8 text-emerald-400 mb-2" />
            <p className="text-xs font-semibold text-gray-700">{t('topbar.allCaughtUp')}</p>
            <p className="text-[11px] text-gray-400 mt-1 max-w-[200px]">
              {t('topbar.noNotifications')}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {followups.map((item) => (
              <Link
                key={item.id}
                href={`/follow-ups?id=${item.id}`}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-50/60 border border-gray-100 hover:bg-emerald-50/40 hover:border-emerald-200 transition-all group"
              >
                <div className="flex items-center gap-3">
                  {/* Avatar circle */}
                  <div className="w-8 h-8 rounded-full bg-[#103D2F] text-amber-300 font-bold text-xs flex items-center justify-center shrink-0">
                    {item.patientName.charAt(0)}
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#19251F] group-hover:text-[#16834A] transition-colors">
                      {item.patientName}
                    </span>
                    <span className="text-[11px] text-[#77827B]">
                      {item.reason || 'Follow-up consultation'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#16834A] bg-[#E8F3E9] px-2 py-0.5 rounded-full font-semibold">
                    {item.dueDate}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#16834A] group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
