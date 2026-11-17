'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Database,
  ChevronDown,
  ChevronRight,
  FileText,
  Clock,
  BarChart2,
  Settings,
  CircleDot,
} from 'lucide-react';
import { BrandIdentity } from '../branding/BrandIdentity';
import { SageArtwork } from './SageArtwork';
import { useTranslation } from '@/i18n/LanguageContext';

export function Sidebar({ collapsed, setCollapsed }: { collapsed?: boolean; setCollapsed?: (v: boolean) => void }) {
  const pathname = usePathname();
  const { t, isTamil } = useTranslation();
  const [medicalDbOpen, setMedicalDbOpen] = useState(pathname.startsWith('/medical-database'));

  const navItems = [
    { key: 'dashboard', name: t('nav.dashboard'), href: '/', icon: LayoutDashboard },
    { key: 'patients', name: t('nav.patients'), href: '/patients', icon: Users },
    { key: 'consultation', name: t('nav.consultation'), href: '/consultations', icon: Stethoscope },
    {
      key: 'medicalDatabase',
      name: t('nav.medicalDatabase'),
      href: '/medical-database',
      icon: Database,
      subItems: [
        { key: 'diseases', name: t('nav.diseases'), href: '/medical-database/diseases' },
        { key: 'symptoms', name: t('nav.symptoms'), href: '/medical-database/symptoms' },
        { key: 'medicines', name: t('nav.medicines'), href: '/medical-database/medicines' },
      ],
    },
    { key: 'prescriptions', name: t('nav.prescriptions'), href: '/prescriptions', icon: FileText },
    { key: 'followUps', name: t('nav.followUps'), href: '/follow-ups', icon: Clock },
    { key: 'reports', name: t('nav.reports'), href: '/reports', icon: BarChart2 },
    { key: 'settings', name: t('nav.settings'), href: '/settings', icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 flex flex-col justify-between select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
      style={{
        backgroundColor: '#092C23',
        borderRight: '1px solid rgba(22, 131, 74, 0.15)',
        boxShadow: '4px 0 24px rgba(0, 0, 0, 0.15)',
      }}
    >
      {/* Top Brand Block */}
      <div className="pt-6 pb-4 px-4 border-b border-emerald-900/40">
        <Link href="/" className="block">
          <BrandIdentity light={true} />
        </Link>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
        {navItems.map((item) => {
          const active = isActive(item.href);
          const hasChildren = item.subItems && item.subItems.length > 0;

          if (hasChildren) {
            return (
              <div key={item.key} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setMedicalDbOpen(!medicalDbOpen)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                    active
                      ? 'bg-[#165643] text-white shadow-[0_2px_12px_rgba(22,131,74,0.3)]'
                      : 'text-emerald-100/80 hover:bg-[#103D2F] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className={`w-5 h-5 transition-transform duration-200 ${active ? 'text-amber-400' : 'text-emerald-300/80 group-hover:text-white'}`} />
                    {!collapsed && <span className={isTamil ? 'font-tamil text-xs' : ''}>{item.name}</span>}
                  </div>
                  {!collapsed && (
                    medicalDbOpen ? (
                      <ChevronDown className="w-4 h-4 text-emerald-300/70" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-emerald-300/70" />
                    )
                  )}
                </button>

                {/* Sub-menu accordion */}
                {medicalDbOpen && !collapsed && (
                  <div className="pl-9 pr-2 py-1 space-y-1">
                    {item.subItems?.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.key}
                          href={sub.href}
                          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            subActive
                              ? 'text-amber-300 font-semibold bg-white/10'
                              : 'text-emerald-200/70 hover:text-white hover:bg-white/5'
                          } ${isTamil ? 'font-tamil' : ''}`}
                        >
                          <CircleDot className={`w-2 h-2 ${subActive ? 'text-amber-400' : 'text-emerald-500'}`} />
                          <span>{sub.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                active
                  ? 'bg-[#1A5442] text-white shadow-[0_2px_12px_rgba(22,131,74,0.25)] ring-1 ring-emerald-500/30'
                  : 'text-emerald-100/80 hover:bg-[#103D2F] hover:text-white'
              }`}
            >
              <item.icon
                className={`w-5 h-5 transition-transform duration-200 ${
                  active ? 'text-amber-400' : 'text-emerald-300/80 group-hover:text-white'
                }`}
              />
              {!collapsed && <span className={isTamil ? 'font-tamil text-xs' : ''}>{item.name}</span>}
            </Link>
          );
        })}
      </div>

      {/* Classical Sage Line-Art Illustration at Bottom */}
      {!collapsed && (
        <div className="px-4 pb-4 pt-1 pointer-events-none">
          <SageArtwork />
        </div>
      )}
    </aside>
  );
}
