'use client';

import React, { useEffect, useState } from 'react';
import { Users, Calendar, Leaf, Sparkles, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { ApiClient } from '@/lib/api';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { HeroBanner } from '@/components/dashboard/HeroBanner';
import { StatCard } from '@/components/dashboard/StatCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { ConsultationTrendChart } from '@/components/dashboard/ConsultationTrendChart';
import { PatientOverviewChart } from '@/components/dashboard/PatientOverviewChart';
import { TodaySchedule } from '@/components/dashboard/TodaySchedule';
import { RecentConsultationsTable } from '@/components/dashboard/RecentConsultationsTable';
import { PendingFollowupsList } from '@/components/dashboard/PendingFollowupsList';
import { useTranslation } from '@/i18n/LanguageContext';

export default function DashboardPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { t, isTamil } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  // Live backend data states
  const [metrics, setMetrics] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [patientOverview, setPatientOverview] = useState<any>(null);
  const [todaySchedule, setTodaySchedule] = useState<any[]>([]);
  const [recentConsultations, setRecentConsultations] = useState<any[]>([]);
  const [pendingFollowups, setPendingFollowups] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboard = async () => {
      setDataLoading(true);
      try {
        const [m, t, p, s, r, f] = await Promise.allSettled([
          ApiClient.dashboard.metrics(),
          ApiClient.dashboard.consultationTrend(30),
          ApiClient.dashboard.patientOverview(),
          ApiClient.dashboard.todaySchedule(),
          ApiClient.dashboard.recentConsultations(5),
          ApiClient.dashboard.pendingFollowups(5),
        ]);

        if (m.status === 'fulfilled') setMetrics(m.value);
        if (t.status === 'fulfilled') setTrendData(t.value);
        if (p.status === 'fulfilled') setPatientOverview(p.value);
        if (s.status === 'fulfilled') setTodaySchedule(s.value);
        if (r.status === 'fulfilled') setRecentConsultations(r.value);
        if (f.status === 'fulfilled') setPendingFollowups(f.value);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setDataLoading(false);
      }
    };

    fetchDashboard();
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      {/* Dark Forest Green Sidebar */}
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      {/* Main Content Area */}
      <div
        className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${
          collapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Topbar */}
        <Topbar
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed(!collapsed)}
        />

        {/* Dashboard Canvas Container */}
        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Row 1: Hero Apothecary Banner & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex">
              <div className="w-full">
                <HeroBanner />
              </div>
            </div>
            <div className="lg:col-span-4 flex">
              <div className="w-full">
                <QuickActions />
              </div>
            </div>
          </div>

          {/* Row 2: 4 Real Database Aggregate Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title={t('dashboard.totalPatients')}
              value={dataLoading ? '...' : (metrics?.totalPatients?.value ?? 0)}
              change={metrics?.totalPatients?.change}
              isPositive={metrics?.totalPatients?.isPositive ?? true}
              icon={<Users className="w-6 h-6 text-[#16834A]" />}
              iconBgColor="bg-[#E8F3E9]"
            />
            <StatCard
              title={t('dashboard.todayConsultations')}
              value={dataLoading ? '...' : (metrics?.todayConsultations?.value ?? 0)}
              change={metrics?.todayConsultations?.change}
              isPositive={true}
              icon={<Calendar className="w-6 h-6 text-indigo-600" />}
              iconBgColor="bg-indigo-50"
            />
            <StatCard
              title={isTamil ? 'சித்த நோய்கள்' : 'Diseases in Database'}
              value={dataLoading ? '...' : (metrics?.diseasesCount?.value ?? 0)}
              icon={<Leaf className="w-6 h-6 text-amber-700" />}
              iconBgColor="bg-amber-50"
            />
            <StatCard
              title={t('dashboard.verifiedMedicines')}
              value={dataLoading ? '...' : (metrics?.medicinesCount?.value ?? 0)}
              icon={<Sparkles className="w-6 h-6 text-teal-700" />}
              iconBgColor="bg-teal-50"
            />
          </div>

          {/* Row 3: Trend Chart, Donut Chart, and Today's Schedule */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Consultation Trend Area Chart */}
            <div className="lg:col-span-5 flex">
              <div className="w-full">
                <ConsultationTrendChart data={trendData} loading={dataLoading} />
              </div>
            </div>

            {/* Patient Overview Donut Chart */}
            <div className="lg:col-span-4 flex">
              <div className="w-full">
                <PatientOverviewChart data={patientOverview} loading={dataLoading} />
              </div>
            </div>

            {/* Today's Schedule */}
            <div className="lg:col-span-3 flex">
              <div className="w-full">
                <TodaySchedule items={todaySchedule} loading={dataLoading} />
              </div>
            </div>
          </div>

          {/* Row 4: Recent Consultations Table & Pending Follow-ups */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Table */}
            <div className="lg:col-span-8">
              <RecentConsultationsTable items={recentConsultations} loading={dataLoading} />
            </div>

            {/* Pending Follow-ups */}
            <div className="lg:col-span-4">
              <PendingFollowupsList items={pendingFollowups} loading={dataLoading} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
