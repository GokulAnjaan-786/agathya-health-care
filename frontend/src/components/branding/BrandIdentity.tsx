'use client';

import React from 'react';
import { BrandLogo } from './BrandLogo';

interface BrandIdentityProps {
  className?: string;
  light?: boolean;
}

export function BrandIdentity({ className = '', light = true }: BrandIdentityProps) {
  return (
    <div className={`flex items-center gap-3 px-2 ${className}`}>
      <BrandLogo showText={true} light={light} size={40} />
    </div>
  );
}

