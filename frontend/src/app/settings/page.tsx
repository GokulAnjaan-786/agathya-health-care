'use client';

import React, { useState } from 'react';
import { Settings, Building2, Palette, Languages, Check, Loader2 } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { branding } from '@/config/branding';
import { useTranslation } from '@/i18n/LanguageContext';
import { Language } from '@/i18n/config';

export default function SettingsPage() {
  const { t, language, setLanguage } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [savingLang, setSavingLang] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleLanguageChange = async (newLang: Language) => {
    if (newLang === language) return;
    setSavingLang(true);
    setSavedSuccess(false);
    try {
      await setLanguage(newLang);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Failed to change language:', e);
    } finally {
      setSavingLang(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2 font-serif">
              <Settings className="w-6 h-6 text-[#16834A]" />
              <span>{t('settings.title')}</span>
            </h2>
            <p className="text-xs text-[#77827B] mt-0.5">
              {t('settings.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Language & Localization Settings */}
            <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-4 md:col-span-2">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2.5 text-[#103D2F] font-bold text-sm">
                  <Languages className="w-5 h-5 text-[#16834A]" />
                  <h3 className="font-serif">{t('settings.languagePreferences')}</h3>
                </div>

                {savedSuccess && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 animate-in fade-in duration-200">
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('settings.preferencesSaved')}</span>
                  </span>
                )}
              </div>

              <p className="text-xs text-[#77827B]">
                {language === 'ta'
                  ? 'பயன்பாட்டின் அனைத்து திரைகள், வழிகாட்டல்கள், குறிகுணப் பகுப்பாய்வு மற்றும் மருந்துச் சீட்டுகளுக்கான இடைமுக மொழியைத் தேர்ந்தெடுக்கவும். உங்கள் விருப்பத்தேர்வு தானாகவே உங்களது மருத்துவர் சுயவிவரத்தில் சேமிக்கப்படும்.'
                  : 'Select the primary user interface language across all clinical modules, navigation, CDSS intelligence, and prescriptions. Your selection persists across sessions and is saved in your doctor profile.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* English Option */}
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  disabled={savingLang}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                    language === 'en'
                      ? 'bg-emerald-50/60 border-[#16834A] ring-2 ring-[#16834A]/20 shadow-sm'
                      : 'bg-white border-[#E6E9E3] hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center font-bold text-sm text-[#103D2F]">
                      EN
                    </span>
                    <div>
                      <span className="font-bold text-sm text-[#19251F] block">English</span>
                      <span className="text-[11px] text-[#77827B]">Standard Clinical Terminology</span>
                    </div>
                  </div>
                  {language === 'en' && (
                    <span className="w-6 h-6 rounded-full bg-[#16834A] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>

                {/* Tamil Option */}
                <button
                  type="button"
                  onClick={() => handleLanguageChange('ta')}
                  disabled={savingLang}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                    language === 'ta'
                      ? 'bg-emerald-50/60 border-[#16834A] ring-2 ring-[#16834A]/20 shadow-sm'
                      : 'bg-white border-[#E6E9E3] hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center font-bold text-sm text-[#103D2F] font-serif">
                      த
                    </span>
                    <div>
                      <span className="font-bold text-sm text-[#19251F] block font-serif">தமிழ் (Tamil)</span>
                      <span className="text-[11px] text-[#77827B]">பாரம்பரிய சித்த மருத்துவக் கலைச்சொற்கள்</span>
                    </div>
                  </div>
                  {language === 'ta' && (
                    <span className="w-6 h-6 rounded-full bg-[#16834A] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Clinic Info */}
            <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-[#103D2F] font-bold text-sm">
                <Building2 className="w-4 h-4 text-[#16834A]" />
                <h3 className="font-serif">{t('settings.clinicInfo')}</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-gray-500 font-bold mb-1">{t('settings.clinicName')}</label>
                  <input
                    type="text"
                    defaultValue={branding.contact.clinicDefaultName}
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 font-bold mb-1">{t('settings.ayushRegNumber')}</label>
                  <input
                    type="text"
                    defaultValue="AYUSH-TN-2021-CL-0042"
                    className="w-full p-2.5 border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 font-bold mb-1">{t('settings.address')}</label>
                  <input
                    type="text"
                    defaultValue="14, Anna Salai, Guindy, Chennai, Tamil Nadu - 600032"
                    className="w-full p-2.5 border rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Central Branding Info */}
            <div className="bg-white rounded-3xl p-6 border border-[#E6E9E3] shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-[#103D2F] font-bold text-sm">
                <Palette className="w-4 h-4 text-[#C9A64B]" />
                <h3 className="font-serif">{t('settings.brandingInfo')}</h3>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                <strong>Notice:</strong> The brand name <code>{branding.name}</code> is currently driven by <code>src/config/branding.ts</code>. The platform is completely decoupled from this working name and can be rebranded instantly via environment variables (<code>NEXT_PUBLIC_APP_NAME</code>).
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-gray-500 font-bold mb-1">{t('settings.systemTechnicalId')}</label>
                  <input
                    type="text"
                    disabled
                    value={branding.id}
                    className="w-full p-2.5 border rounded-xl bg-gray-100 font-mono text-gray-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-500 font-bold mb-1">{t('settings.workingBrandName')}</label>
                  <input
                    type="text"
                    disabled
                    value={branding.name}
                    className="w-full p-2.5 border rounded-xl bg-gray-100 font-bold text-[#103D2F]"
                  />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
