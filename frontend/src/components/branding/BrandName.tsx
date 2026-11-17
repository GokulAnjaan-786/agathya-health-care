'use client';

import React from 'react';
import { branding } from '@/config/branding';

interface BrandNameProps {
  className?: string;
  withTagline?: boolean;
  light?: boolean;
}

export function BrandName({ className = '', withTagline = false, light = false }: BrandNameProps) {
  return (
    <div className={`inline-flex flex-col ${className}`}>
      <span className={`font-serif text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-[#103D2F]'}`}>
        {branding.name}
      </span>
      {withTagline && (
        <span className={`text-xs ${light ? 'text-emerald-200/80' : 'text-[#77827B]'}`}>
          {branding.tagline}
        </span>
      )}
    </div>
  );
}

