'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Loader2, ArrowRight, Globe } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { useTranslation } from '@/i18n/LanguageContext';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { t, language, setLanguage } = useTranslation();
  const [email, setEmail] = useState('dr.rajan@siddhahealth.local');
  const [password, setPassword] = useState('Password@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email, password);
      router.push('/');
    } catch (err: any) {
      setError(err.message || t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F7F5EF] relative overflow-hidden">
      {/* Decorative leaf watermarks */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#103D2F]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#C9A64B]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Language Switcher in Corner */}
      <div className="absolute top-6 right-6 z-20">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur-xs p-1 rounded-xl border border-[#E6E9E3] shadow-xs">
          <Globe className="w-3.5 h-3.5 text-[#16834A] ml-2 mr-1" />
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              language === 'en'
                ? 'bg-[#103D2F] text-white shadow-xs'
                : 'text-gray-600 hover:text-[#103D2F]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer font-serif ${
              language === 'ta'
                ? 'bg-[#103D2F] text-white shadow-xs'
                : 'text-gray-600 hover:text-[#103D2F]'
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-xl border border-[#E6E9E3] relative z-10">
        {/* Brand identity header */}
        <div className="flex flex-col items-center text-center mb-8">
          <BrandLogo size={52} showText={true} />
          <h2 className="text-base font-bold text-[#103D2F] mt-3 font-serif">
            {t('auth.loginTitle')}
          </h2>
          <p className="text-xs text-[#77827B] mt-1 max-w-xs">
            {t('auth.loginSubtitle')}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 animate-in fade-in duration-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#19251F] uppercase tracking-wider mb-1.5">
              {t('auth.emailLabel')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-800/60">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dr.rajan@siddhahealth.local"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E6E9E3] text-sm text-[#19251F] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A] transition-all bg-gray-50/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#19251F] uppercase tracking-wider mb-1.5">
              {t('auth.passwordLabel')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-800/60">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E6E9E3] text-sm text-[#19251F] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A] transition-all bg-gray-50/50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 px-4 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all disabled:opacity-70 group cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('common.loading')}</span>
              </>
            ) : (
              <>
                <span>{t('auth.signInBtn')}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 flex flex-col items-center text-center">
          <p className="text-[11px] text-[#77827B]">
            {t('auth.ayushAuthorized')}
          </p>
          <p className="text-[11px] font-mono font-medium text-[#103D2F] mt-0.5">
            dr.rajan@siddhahealth.local / Password@123
          </p>
        </div>
      </div>
    </div>
  );
}
