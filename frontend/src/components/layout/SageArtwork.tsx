'use client';

import React from 'react';

export function SageArtwork({ className = '' }: { className?: string }) {
  return (
    <div className={`relative w-full overflow-hidden select-none pointer-events-none ${className}`}>
      <svg
        viewBox="0 0 240 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto opacity-75 drop-shadow-[0_2px_8px_rgba(201,166,75,0.25)]"
      >
        {/* Botanical leaf flourishes left and right */}
        <g stroke="#C9A64B" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Left leaves */}
          <path d="M10 170 C20 140 15 110 5 95 C25 105 35 130 30 170" />
          <path d="M25 140 C45 130 55 115 50 95 C40 115 30 130 25 140" />
          <path d="M15 120 C30 100 40 80 30 65 C20 85 18 105 15 120" />
          <path d="M5 95 C12 80 18 60 12 45 C8 60 7 80 5 95" />

          {/* Right leaves */}
          <path d="M230 170 C220 140 225 110 235 95 C215 105 205 130 210 170" />
          <path d="M215 140 C195 130 185 115 190 95 C200 115 210 130 215 140" />
          <path d="M225 120 C210 100 200 80 210 65 C220 85 222 105 225 120" />

          {/* Sage Head & Jata (Topknot of hair) */}
          <ellipse cx="80" cy="55" rx="14" ry="17" />
          {/* Hair knot */}
          <circle cx="80" cy="33" r="8" />
          <path d="M72 35 C70 25 90 25 88 35" />
          {/* Beard profile */}
          <path d="M72 65 C68 85 85 92 88 95 C90 85 92 70 92 65" />
          {/* Face details */}
          <path d="M70 52 C73 53 76 52 79 50" />
          <path d="M68 57 C72 58 75 58 78 57" />
          <path d="M70 63 C74 63 76 62 80 62" />

          {/* Torso & Rudraksha mala beads */}
          <path d="M68 80 C50 95 45 125 40 165" />
          <path d="M88 95 C100 110 105 130 110 165" />
          {/* Sacred thread / Mala */}
          <path d="M78 82 C65 100 70 125 85 140" strokeDasharray="2 3" strokeWidth="1.5" />

          {/* Arms holding the pestle */}
          <path d="M48 105 C55 120 70 130 90 125" strokeWidth="1.5" />
          <path d="M95 110 C90 125 85 135 100 138" strokeWidth="1.5" />

          {/* Pestle held in hand */}
          <path d="M102 115 L115 148" strokeWidth="2.5" />

          {/* Classical Boat-shaped Stone Mortar (Kalvam) */}
          <path d="M75 148 C90 165 145 165 160 148 C155 140 80 140 75 148 Z" fill="#C9A64B" fillOpacity="0.15" strokeWidth="1.8" />
          {/* Medicine paste inside kalvam */}
          <ellipse cx="118" cy="148" rx="32" ry="5" strokeWidth="1" strokeDasharray="3 2" />

          {/* Seated crossed legs */}
          <path d="M40 165 C60 172 130 172 165 165" strokeWidth="1.5" />
          <path d="M30 170 L175 170" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
}

