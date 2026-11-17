'use client';
import { redirect } from 'next/navigation';
import { useEffect } from 'react';

export default function DiseasesRedirect() {
  useEffect(() => {
    window.location.href = '/medical-database';
  }, []);
  return null;
}

