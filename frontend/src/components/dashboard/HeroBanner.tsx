'use client';

import React from 'react';
import { useTranslation } from '@/i18n/LanguageContext';

export function HeroBanner() {
  const { t, isTamil } = useTranslation();

  return (
    <div
      className="relative w-full h-full overflow-hidden rounded-2xl border border-[#E6E9E3] select-none min-h-[185px] sm:min-h-[200px] lg:min-h-[215px] flex items-center bg-[#FAF7F0]"
    >
      {/* 1. Full-Bleed Siddha Hero Background (Preserves herbs, mortar & pestle, sage illustration, and green landscape) */}
      <div
        className="absolute inset-0 bg-no-repeat pointer-events-none"
        style={{
          backgroundImage: `url('/images/dashboard-hero-clean.jpg')`,
          backgroundPosition: 'right center',
          backgroundSize: 'cover',
        }}
      />

      {/* 2. Text Content Container: Consistent ~30px Left Padding, Sharp & Clean with Zero Shadows */}
      <div className="relative z-10 w-full max-w-xl lg:max-w-2xl pl-6 sm:pl-[30px] pr-4 py-5 flex flex-col justify-center">
        {/* Badge: Aligned to the 30px left starting position */}
        <div className="flex items-center mb-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#103D2F]/10 text-[#103D2F] text-[11px] font-semibold tracking-wide uppercase border border-[#103D2F]/15">
            <span className="w-2 h-2 rounded-full bg-[#16834A] shrink-0"></span>
            <span className={isTamil ? 'font-tamil tracking-normal' : ''}>{t('dashboard.badge')}</span>
          </div>
        </div>

        {/* Heading: Elegant Bold Serif, Dark Forest Green, Clean & Sharp */}
        <h2 className={`text-2xl sm:text-3xl lg:text-[30px] font-bold text-[#103D2F] leading-tight tracking-tight max-w-lg ${isTamil ? 'font-tamil leading-snug' : 'font-serif'}`}>
          {t('dashboard.heroHeading')}
        </h2>

        {/* Subtitle: Comfortable Spacing, Warm Ivory & Sage Palette */}
        <p className={`mt-2.5 text-xs sm:text-sm font-medium text-[#4D6054] flex flex-wrap items-center gap-2 ${isTamil ? 'font-tamil' : ''}`}>
          <span>{t('dashboard.heroSubheading1')}</span>
          <span className="text-[#C9A64B] font-bold">•</span>
          <span>{t('dashboard.heroSubheading2')}</span>
          <span className="text-[#C9A64B] font-bold">•</span>
          <span>{t('dashboard.heroSubheading3')}</span>
        </p>
      </div>
    </div>
  );
}
