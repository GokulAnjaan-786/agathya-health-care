'use client';

import React, { useState } from 'react';
import { BarChart2, TrendingUp, Users, CheckCircle, Clock } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useTranslation } from '@/i18n/LanguageContext';

export default function ReportsPage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2 font-serif">
              <BarChart2 className="w-6 h-6 text-[#16834A]" />
              <span>{t('reports.title')}</span>
            </h2>
            <p className="text-xs text-[#77827B] mt-0.5">
              {t('reports.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm">
              <span className="text-xs text-gray-500 font-bold uppercase">
                {language === 'ta' ? 'சராசரி குணமடையும் விகிதம்' : 'Average Recovery Rate'}
              </span>
              <p className="text-2xl font-extrabold text-[#16834A] mt-1">82.4%</p>
              <p className="text-xs text-gray-400 mt-1">
                {language === 'ta' ? 'மறுபரிசோதனை மதிப்பீடுகளின் அடிப்படையில்' : 'Based on follow-up evaluations'}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm">
              <span className="text-xs text-gray-500 font-bold uppercase">
                {language === 'ta' ? 'அதிகமாகப் பதிவான நோய்' : 'Most Prevalent Condition'}
              </span>
              <p className="text-xl font-bold text-[#103D2F] mt-1 font-serif">
                {language === 'ta' ? 'கீழ் வாதம் (மூட்டு வலி)' : 'Keel Vatham (Joint Pain)'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {language === 'ta' ? 'மொத்த ஆலோசனைகளில் 38%' : '38% of total clinic consultations'}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#E6E9E3] shadow-sm">
              <span className="text-xs text-gray-500 font-bold uppercase">
                {language === 'ta' ? 'அதிகம் பரிந்துரைக்கப்பட்ட மருந்து' : 'Top Prescribed Formulation'}
              </span>
              <p className="text-xl font-bold text-[#103D2F] mt-1 font-serif">
                {language === 'ta' ? 'அமுக்கரா சூரணம்' : 'Amukkara Chooranam'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {language === 'ta' ? 'பாரம்பரிய அசுவகந்தி ஊட்ட மருந்து' : 'Standard Ashwagandha rejuvenator'}
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
