'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon: React.ReactNode;
  iconBgColor?: string;
}

export function StatCard({
  title,
  value,
  change,
  isPositive = true,
  icon,
  iconBgColor = 'bg-emerald-50 text-emerald-700',
}: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex items-center justify-between transition-all hover:shadow-md">
      <div className="flex items-center gap-4">
        {/* Icon circle well */}
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 ${iconBgColor}`}>
          {icon}
        </div>

        {/* Text details */}
        <div>
          <span className="text-2xl font-bold tracking-tight text-[#19251F]">
            {value}
          </span>
          <p className="text-xs font-medium text-[#77827B] mt-0.5">{title}</p>
        </div>
      </div>

      {/* Delta chip if provided */}
      {change && (
        <div className="flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-[#E8F3E9] text-[#16834A] text-xs font-bold self-end mb-1">
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span>{change}</span>
        </div>
      )}
    </div>
  );
}

