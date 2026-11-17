'use client';

import React from 'react';
import { branding } from '@/config/branding';

interface BrandLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  light?: boolean;
}

export function BrandLogo({ className = '', size = 36, showText = false, light = false }: BrandLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Botanical dual leaves vector icon */}
      <div 
        className="flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600/30 to-amber-500/20 p-2 shadow-inner border border-emerald-500/30"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full text-emerald-400"
        >
          {/* Large primary leaf */}
          <path
            d="M16 4C16 4 27 6 27 19C27 25 21 28 16 28C16 28 16 16 7 11C11 7 16 4 16 4Z"
            fill="#C9A64B"
            fillOpacity="0.85"
          />
          {/* Secondary soft green overlay leaf */}
          <path
            d="M16 28C16 28 6 25 6 15C6 9 11 6 16 4C14 11 16 21 16 28Z"
            fill="#16834A"
          />
          {/* Center vein */}
          <path
            d="M16 28C16 22 17 14 24 9"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className={`font-serif text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-[#103D2F]'}`}>
            {branding.name}
          </span>
          <span className={`text-[10px] uppercase font-medium tracking-wider ${light ? 'text-emerald-300/80' : 'text-[#77827B]'}`}>
            {branding.subTitle}
          </span>
        </div>
      )}
    </div>
  );
}

