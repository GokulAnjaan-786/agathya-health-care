'use client';
import { useEffect } from 'react';

export default function SymptomsRedirect() {
  useEffect(() => {
    window.location.href = '/medical-database';
  }, []);
  return null;
}

