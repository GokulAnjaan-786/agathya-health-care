'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon, Users } from 'lucide-react';

interface PatientOverviewProps {
  data?: {
    total: number;
    breakdown: { status: string; label: string; count: number; percentage: number; color: string }[];
  };
  loading?: boolean;
}

export function PatientOverviewChart({ data, loading }: PatientOverviewProps) {
  const breakdown = data?.breakdown || [];
  const total = data?.total ?? 0;
  const hasPatients = total > 0;

  // Placeholder ring when 0 patients to maintain layout symmetry
  const displayBreakdown = hasPatients
    ? breakdown
    : [{ status: 'EMPTY', label: 'No Patients', count: 0, percentage: 100, color: '#E6E9E3' }];

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="p-1.5 rounded-lg bg-emerald-50 text-[#16834A]">
          <PieIcon className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-bold text-[#19251F]">Patient Overview</h3>
      </div>

      {/* Donut and Legend row */}
      {loading ? (
        <div className="w-full h-44 flex flex-col items-center justify-center text-gray-400 gap-2">
          <div className="w-5 h-5 border-2 border-[#16834A] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs">Loading patient stats...</span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
          {/* Donut Chart with Center Text */}
          <div className="relative w-44 h-44 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                {hasPatients && (
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const item = payload[0].payload;
                        return (
                          <div className="bg-white px-3 py-1.5 rounded-xl shadow-lg border border-gray-100 text-xs font-medium">
                            <span className="font-bold" style={{ color: item.color }}>
                              {item.label}:
                            </span>{' '}
                            {item.percentage}% ({item.count})
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                )}
                <Pie
                  data={displayBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={hasPatients ? 3 : 0}
                  dataKey="percentage"
                >
                  {displayBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Center Callout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-extrabold text-[#19251F] leading-tight">
                {total}
              </span>
              <span className="text-[10px] font-medium text-[#77827B]">Patients</span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-col gap-2.5 w-full sm:w-auto pr-2">
            {hasPatients ? (
              breakdown.map((item) => (
                <div key={item.status} className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs text-[#77827B] font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#19251F]">
                    {item.percentage}%
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center sm:text-left py-2">
                <p className="text-xs text-gray-500 font-medium">No patient records yet</p>
                <p className="text-[11px] text-gray-400">Register patients to see treatment breakdown</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
