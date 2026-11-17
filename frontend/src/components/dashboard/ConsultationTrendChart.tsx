'use client';

import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, ChevronDown, Activity } from 'lucide-react';

interface ConsultationTrendProps {
  data?: { date: string; consultations: number }[];
  loading?: boolean;
}

export function ConsultationTrendChart({ data, loading }: ConsultationTrendProps) {
  const [timeRange] = useState('Last 30 Days');
  const chartData = data && data.length > 0 ? data : [];
  const hasData = chartData.length > 0 && chartData.some((d) => d.consultations > 0);

  return (
    <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-50 text-[#16834A]">
            <TrendingUp className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#19251F]">Consultation Trend</h3>
        </div>

        <button
          type="button"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E9E3] text-xs font-semibold text-[#77827B] hover:bg-gray-50 transition-colors"
        >
          <span>{timeRange}</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Chart Canvas or Zero State */}
      <div className="w-full h-56 pt-2 flex items-center justify-center">
        {loading ? (
          <div className="flex flex-col items-center justify-center text-gray-400 gap-2">
            <div className="w-6 h-6 border-2 border-[#16834A] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Loading trend data...</span>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-gray-400 text-center px-4">
            <Activity className="w-8 h-8 text-gray-300 mb-2" />
            <p className="text-xs font-medium text-gray-600">No consultation data available</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Consultations conducted will appear here</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="consultationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16834A" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#16834A" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F3EF" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#77827B', fontSize: 10 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#77827B', fontSize: 10 }}
                domain={[0, (dataMax: number) => Math.max(dataMax + 2, 5)]}
                allowDecimals={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-[#103D2F] text-white px-3 py-1.5 rounded-xl shadow-lg text-xs font-medium border border-emerald-500/30 flex items-center gap-2">
                        <span className="font-bold text-amber-300">
                          {payload[0].value} Consultations
                        </span>
                        <span className="text-emerald-200 text-[10px]">
                          {payload[0].payload.date}
                        </span>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="consultations"
                stroke="#16834A"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#consultationGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
