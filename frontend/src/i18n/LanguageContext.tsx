'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from './config';
import enTranslations from './locales/en.json';
import taTranslations from './locales/ta.json';
import { ApiClient } from '@/lib/api';

const dictionaries: Record<Language, any> = {
  en: enTranslations,
  ta: taTranslations,
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string, params?: Record<string, string | number>) => string;
  isTamil: boolean;
  isEnglish: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const [mounted, setMounted] = useState(false);

  // Initialize language from localStorage on client-side mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (stored === 'en' || stored === 'ta') {
        setLanguageState(stored);
        document.documentElement.lang = stored;
        if (stored === 'ta') {
          document.documentElement.classList.add('font-tamil');
        } else {
          document.documentElement.classList.remove('font-tamil');
        }
      } else {
        document.documentElement.lang = DEFAULT_LANGUAGE;
      }
    } catch (e) {
      // Storage unavailable fallback
    }
    setMounted(true);
  }, []);

  const setLanguage = async (newLang: Language) => {
    if (newLang !== 'en' && newLang !== 'ta') return;
    setLanguageState(newLang);

    // 1. Immediate DOM updates
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLang;
      if (newLang === 'ta') {
        document.documentElement.classList.add('font-tamil');
      } else {
        document.documentElement.classList.remove('font-tamil');
      }
    }

    // 2. Persist in localStorage
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, newLang);
    } catch (e) {
      console.warn('Failed to save language to localStorage:', e);
    }

    // 3. Persist to doctor's backend settings if authenticated
    try {
      await ApiClient.request('/auth/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ preferredLanguage: newLang }),
      });
    } catch (err) {
      // Silently ignore if unauthenticated or offline
    }
  };

  // Nested dot-notation key lookup with variable interpolation and fallback
  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let value: any = dictionaries[language];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        value = undefined;
        break;
      }
    }

    // Fallback to English if translation is missing in active language
    if (value === undefined && language !== 'en') {
      let fallbackValue: any = dictionaries['en'];
      for (const k of keys) {
        if (fallbackValue && typeof fallbackValue === 'object' && k in fallbackValue) {
          fallbackValue = fallbackValue[k];
        } else {
          fallbackValue = undefined;
          break;
        }
      }
      value = fallbackValue;
    }

    if (typeof value !== 'string') {
      return key; // return key if not found
    }

    // Replace variables in {{key}} or {key}
    if (params) {
      return Object.entries(params).reduce((acc, [paramKey, paramVal]) => {
        const regex1 = new RegExp(`{{\\s*${paramKey}\\s*}}`, 'g');
        const regex2 = new RegExp(`{\\s*${paramKey}\\s*}`, 'g');
        return acc.replace(regex1, String(paramVal)).replace(regex2, String(paramVal));
      }, value);
    }

    return value;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        isTamil: language === 'ta',
        isEnglish: language === 'en',
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

export function useTranslation() {
  return useLanguage();
}

