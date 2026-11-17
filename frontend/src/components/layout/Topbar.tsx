'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Menu,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  UserCircle2,
  Cross,
  Calendar,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Globe,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { branding } from '@/config/branding';
import { ApiClient } from '@/lib/api';
import { GlobalSearchModal } from './GlobalSearchModal';
import { useTranslation } from '@/i18n/LanguageContext';

interface TopbarProps {
  onToggleSidebar?: () => void;
  collapsed?: boolean;
}

export function Topbar({ onToggleSidebar, collapsed }: TopbarProps) {
  const { user, logout } = useAuth();
  const { t, language, setLanguage, isTamil } = useTranslation();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  // Real notification summary state
  const [notifications, setNotifications] = useState<{
    totalCount: number;
    upcomingFollowUpsCount: number;
    pendingApprovalsCount: number;
    items: any[];
  }>({
    totalCount: 0,
    upcomingFollowUpsCount: 0,
    pendingApprovalsCount: 0,
    items: [],
  });

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const [greeting, setGreeting] = useState('');

  // Dynamic doctor greeting based on time of day (deferred to client to prevent prerender hydration errors)
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting(t('topbar.goodMorning'));
    else if (hour < 17) setGreeting(t('topbar.goodAfternoon'));
    else setGreeting(t('topbar.goodEvening'));
  }, [language, t]);

  // Fetch real notification summary
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await ApiClient.notifications.summary();
        if (data) {
          setNotifications(data);
        }
      } catch (err) {
        // Silently handle if unauthenticated or network error
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const doctorName = isTamil && (user?.doctor as any)?.tamilName
    ? (user?.doctor as any).tamilName
    : user?.doctor?.fullName || 'Dr. Rajan';
  const qualification = user?.doctor?.qualification || t('topbar.physicianRole');
  const clinicName = user?.clinic?.name || t('topbar.clinicDefault');

  return (
    <>
      <header
        className={`fixed top-0 right-0 z-30 h-20 transition-all duration-300 flex items-center justify-between px-6 select-none ${
          collapsed ? 'left-20' : 'left-64'
        }`}
        style={{
          backgroundColor: '#F7F5EF',
          borderBottom: '1px solid #E6E9E3',
        }}
      >
        {/* Left: Dynamic Greeting & Sidebar Toggle */}
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleSidebar}
            type="button"
            className="p-2 rounded-xl text-[#103D2F] hover:bg-emerald-900/10 transition-colors"
            title={t('topbar.toggleNavigation')}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#103D2F] flex items-center gap-1.5">
              {greeting || t('topbar.goodMorning')}, {doctorName} <span className="animate-bounce inline-block">👋</span>
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-[#77827B] font-medium mt-0.5">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-emerald-100 text-emerald-700">
                <Cross className="w-2.5 h-2.5" />
              </span>
              <span>{qualification}</span>
              <span className="text-gray-300">•</span>
              <span>{clinicName}</span>
            </div>
          </div>
        </div>

        {/* Middle: Omnibar Global Search Trigger (Ctrl + K) */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="w-full pl-3.5 pr-3 py-2.5 bg-white border border-[#E6E9E3] rounded-full text-xs font-medium text-[#77827B] hover:border-[#16834A] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 transition-all shadow-sm flex items-center justify-between group"
          >
            <div className="flex items-center gap-2 text-emerald-800/60 group-hover:text-emerald-800">
              <Search className="w-4 h-4" />
              <span>{t('topbar.searchPlaceholder')}</span>
            </div>
            <kbd className="inline-flex items-center px-1.5 py-0.5 border border-gray-200 rounded text-[10px] font-mono text-gray-500 bg-gray-50">
              {t('topbar.ctrlK')}
            </kbd>
          </button>
        </div>

        {/* Right: Language Selector, Notifications & Doctor Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* GLOBAL LANGUAGE SELECTOR (தமிழ் | English) */}
          <div className="flex items-center p-1 bg-white border border-[#E6E9E3] rounded-full shadow-xs">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                language === 'en'
                  ? 'bg-[#103D2F] text-white shadow-xs'
                  : 'text-gray-600 hover:text-[#103D2F]'
              }`}
              title="Switch to English"
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                language === 'ta'
                  ? 'bg-[#103D2F] text-white shadow-xs font-tamil'
                  : 'text-gray-600 hover:text-[#103D2F] font-tamil'
              }`}
              title="தமிழுக்கு மாறுக"
            >
              தமிழ்
            </button>
          </div>

          {/* Notification Bell & Real Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2.5 rounded-full bg-white border border-[#E6E9E3] text-[#19251F] hover:bg-emerald-50 transition-colors shadow-sm relative focus:outline-none"
              title={t('topbar.notifications')}
            >
              <Bell className="w-4 h-4 text-emerald-900" />
              {notifications.totalCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow animate-pulse">
                  {notifications.totalCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Panel */}
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E6E9E3] rounded-2xl shadow-xl py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between px-4 pb-2.5 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#103D2F]">{t('topbar.clinicalNotifications')}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {t('topbar.newNotifications', { count: notifications.totalCount })}
                    </span>
                  </div>
                  <Link
                    href="/follow-ups"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-medium text-[#16834A] hover:underline"
                  >
                    {t('nav.followUps')}
                  </Link>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {notifications.items.length === 0 ? (
                    <div className="py-8 text-center text-gray-400">
                      <CheckCircle2 className="w-7 h-7 mx-auto text-emerald-500 mb-1" />
                      <p className="text-xs font-medium text-gray-700">{t('topbar.allCaughtUp')}</p>
                      <p className="text-[11px] text-gray-400">{t('topbar.noNotifications')}</p>
                    </div>
                  ) : (
                    notifications.items.map((item) => (
                      <Link
                        key={item.id}
                        href={item.link}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 p-3 hover:bg-emerald-50/50 transition-colors group"
                      >
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            item.type === 'FOLLOW_UP'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-[#16834A]'
                          }`}
                        >
                          {item.type === 'FOLLOW_UP' ? (
                            <Calendar className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-900 group-hover:text-[#16834A] transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                            {item.description}
                          </p>
                          <span className="text-[10px] text-gray-400 font-mono mt-1 inline-block">
                            {item.dateFormatted}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                <div className="pt-2 px-3 border-t border-gray-100 flex items-center justify-between text-[11px]">
                  <span className="text-gray-400">
                    {notifications.upcomingFollowUpsCount} {t('nav.followUps')}
                  </span>
                  <Link
                    href="/follow-ups"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#16834A] font-semibold flex items-center gap-1 hover:underline"
                  >
                    <span>{t('dashboard.viewAll')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Doctor Profile Pill */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-3 p-1.5 pr-3 bg-white border border-[#E6E9E3] rounded-full hover:shadow-md transition-all focus:outline-none"
            >
              <div className="w-9 h-9 rounded-full bg-emerald-800 text-amber-200 flex items-center justify-center font-bold text-sm border-2 border-emerald-600/30 overflow-hidden">
                <span className="font-serif">DR</span>
              </div>
              <div className="hidden lg:flex flex-col text-left">
                <span className="text-xs font-bold text-[#103D2F] leading-tight">{doctorName}</span>
                <span className="text-[10px] text-[#77827B]">{qualification}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {/* Profile Dropdown */}
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E6E9E3] rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-xs font-bold text-[#103D2F]">{doctorName}</p>
                  <p className="text-[11px] text-gray-500">{user?.email || 'dr.rajan@siddhahealth.local'}</p>
                  <p className="text-[10px] font-mono text-emerald-700 mt-0.5">
                    {user?.doctor?.registrationNumber || 'TN-SID-2018-8421'}
                  </p>
                </div>

                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs text-gray-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                >
                  <UserCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>{t('topbar.systemSettings')}</span>
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>{t('topbar.logout')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Omnibar Modal */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </>
  );
}
