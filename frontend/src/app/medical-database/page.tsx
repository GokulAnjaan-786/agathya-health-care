'use client';

import React, { useState, useEffect } from 'react';
import {
  Database,
  Search,
  Leaf,
  Pill,
  Sparkles,
  Upload,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

export default function MedicalDatabasePage() {
  const { t, language } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'diseases' | 'symptoms' | 'medicines' | 'import'>('diseases');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Entities
  const [diseases, setDiseases] = useState<any[]>([]);
  const [symptoms, setSymptoms] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);

  // Import state
  const [importType, setImportType] = useState<'diseases' | 'medicines' | 'symptoms'>('medicines');
  const [importRawJson, setImportRawJson] = useState('');
  const [importResult, setImportResult] = useState<any>(null);
  const [importing, setImporting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'diseases') {
        const data = await ApiClient.medical.diseases(searchQuery);
        setDiseases(data);
      } else if (activeTab === 'symptoms') {
        const data = await ApiClient.medical.symptoms(searchQuery);
        setSymptoms(data);
      } else if (activeTab === 'medicines') {
        const data = await ApiClient.medical.medicines({ query: searchQuery });
        setMedicines(data);
      }
    } catch (e) {
      console.error('Error fetching medical data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, searchQuery]);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setImportResult(null);
    try {
      const items = JSON.parse(importRawJson);
      if (!Array.isArray(items)) throw new Error('Data must be an array of objects');
      const res = await ApiClient.medical.importBatch(importType, items);
      setImportResult(res);
      fetchData();
    } catch (err: any) {
      alert(`Import error: ${err.message}`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div className={`flex-1 transition-all duration-300 flex flex-col min-h-screen ${collapsed ? 'ml-20' : 'ml-64'}`}>
        <Topbar collapsed={collapsed} onToggleSidebar={() => setCollapsed(!collapsed)} />

        <main className="flex-1 mt-20 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#103D2F] flex items-center gap-2 font-serif">
                <Database className="w-6 h-6 text-[#16834A]" />
                <span>{t('medicines.medicalDatabase.title')}</span>
              </h2>
              <p className="text-xs text-[#77827B] mt-0.5">
                {t('medicines.medicalDatabase.subtitle')}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-3 border-b border-[#E6E9E3] pb-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('diseases')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'diseases'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3.5 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              <Leaf className="w-4 h-4 text-emerald-700" />
              <span>{t('nav.diseases')}</span>
            </button>

            <button
              onClick={() => setActiveTab('symptoms')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'symptoms'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3.5 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>{t('nav.symptoms')}</span>
            </button>

            <button
              onClick={() => setActiveTab('medicines')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'medicines'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3.5 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              <Pill className="w-4 h-4 text-teal-700" />
              <span>{t('nav.medicines')}</span>
            </button>

            <button
              onClick={() => setActiveTab('import')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-white border-t border-x border-[#E6E9E3] text-[#103D2F] -mb-[5px] pb-3.5 shadow-xs'
                  : 'text-[#77827B] hover:text-[#103D2F]'
              }`}
            >
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>{t('medicines.medicalDatabase.dataImport')}</span>
            </button>
          </div>

          {/* Search bar (for data tabs) */}
          {activeTab !== 'import' && (
            <div className="bg-white rounded-2xl p-4 border border-[#E6E9E3] shadow-sm flex items-center justify-between gap-4">
              <div className="relative w-full max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald-800/60">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'diseases'
                      ? t('diseases.searchPlaceholder')
                      : activeTab === 'symptoms'
                      ? t('symptoms.searchPlaceholder')
                      : t('medicines.searchPlaceholder')
                  }
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50/60 border border-[#E6E9E3] rounded-xl text-xs font-medium text-[#19251F] focus:outline-none focus:ring-2 focus:ring-[#16834A]/30 focus:border-[#16834A]"
                />
              </div>

              <div className="text-xs text-[#77827B]">
                {t('cdss.evidenceGrounded')}
              </div>
            </div>
          )}

          {/* Tab 1: Diseases */}
          {activeTab === 'diseases' && (
            <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-[#77827B]">
                  <Loader2 className="w-8 h-8 animate-spin text-[#16834A] mx-auto mb-2" />
                  <p className="text-xs">{t('common.loading')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                        <th className="py-3 px-4">{t('diseases.diseaseCode')}</th>
                        <th className="py-3 px-4">{t('diseases.englishName')}</th>
                        <th className="py-3 px-4">{t('diseases.tamilName')}</th>
                        <th className="py-3 px-4">{t('diseases.description')}</th>
                        <th className="py-3 px-4">{t('diseases.sourceReference')}</th>
                        <th className="py-3 px-4 text-right">{t('common.status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs">
                      {diseases.map((d) => (
                        <tr key={d.id} className="hover:bg-emerald-50/20 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">{d.code}</td>
                          <td className="py-3.5 px-4 font-bold text-[#19251F]">{d.englishName}</td>
                          <td className="py-3.5 px-4 font-semibold text-emerald-800 font-sans">{d.tamilName}</td>
                          <td className="py-3.5 px-4 text-[#77827B] max-w-md">{d.description}</td>
                          <td className="py-3.5 px-4 text-[11px] text-gray-500 italic">{d.sourceReference || 'Ayush Formulary'}</td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E8F3E9] text-[#16834A] border border-[#16834A]/20">
                              {d.verificationStatus === 'VERIFIED' ? t('common.verified') : d.verificationStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Symptoms */}
          {activeTab === 'symptoms' && (
            <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">{t('symptoms.symptomCode')}</th>
                      <th className="py-3 px-4">{t('symptoms.englishName')}</th>
                      <th className="py-3 px-4">{t('symptoms.tamilName')}</th>
                      <th className="py-3 px-4">{t('diseases.description')}</th>
                      <th className="py-3 px-4 text-right">{t('common.status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {symptoms.map((s) => (
                      <tr key={s.id} className="hover:bg-emerald-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">{s.code}</td>
                        <td className="py-3.5 px-4 font-bold text-[#19251F]">{s.englishName}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-800">{s.tamilName}</td>
                        <td className="py-3.5 px-4 text-[#77827B]">{s.description || '—'}</td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E8F3E9] text-[#16834A] border border-[#16834A]/20">
                            {s.verificationStatus === 'VERIFIED' ? t('common.verified') : s.verificationStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Medicines */}
          {activeTab === 'medicines' && (
            <div className="bg-white rounded-2xl border border-[#E6E9E3] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-[#77827B] uppercase tracking-wider">
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4">{t('medicines.englishName')}</th>
                      <th className="py-3 px-4">{t('medicines.formulationType')}</th>
                      <th className="py-3 px-4">{t('medicines.ingredients')}</th>
                      <th className="py-3 px-4">Approved Indications</th>
                      <th className="py-3 px-4">{t('intelligence.vehicle')}</th>
                      <th className="py-3 px-4 text-right">{t('common.status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {medicines.map((m) => (
                      <tr key={m.id} className="hover:bg-emerald-50/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-[#103D2F]">{m.code}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#19251F] block">
                            {language === 'ta' && m.tamilName ? m.tamilName : m.englishName}
                          </span>
                          <span className="text-[11px] text-emerald-800 font-semibold">
                            {language === 'ta' && m.tamilName ? m.englishName : m.tamilName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded bg-gray-100 font-semibold text-[10px] text-gray-700">
                            {m.formulationType}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#77827B] max-w-xs truncate" title={m.ingredients}>
                          {m.ingredients}
                        </td>
                        <td className="py-3.5 px-4 text-[#103D2F] font-medium">{m.approvedIndications}</td>
                        <td className="py-3.5 px-4 text-[#77827B]">
                          {m.instructions?.[0]?.vehicle || 'Warm water / Honey'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E8F3E9] text-[#16834A] border border-[#16834A]/20">
                            {m.verificationStatus === 'VERIFIED' ? t('common.verified') : m.verificationStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: Data Import */}
          {activeTab === 'import' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E6E9E3] shadow-sm max-w-3xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-[#103D2F] font-serif">{t('medicines.medicalDatabase.importEngine')}</h3>
                <p className="text-xs text-[#77827B] mt-1">
                  {t('medicines.medicalDatabase.importEngineDesc')}
                </p>
              </div>

              <form onSubmit={handleImport} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">{t('medicines.medicalDatabase.targetEntityType')}</label>
                  <select
                    value={importType}
                    onChange={(e: any) => setImportType(e.target.value)}
                    className="w-full p-2.5 border border-[#E6E9E3] rounded-xl text-xs font-semibold focus:ring-2 focus:ring-[#16834A]/30"
                  >
                    <option value="medicines">{t('nav.medicines')}</option>
                    <option value="diseases">{t('nav.diseases')}</option>
                    <option value="symptoms">{t('nav.symptoms')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#19251F] mb-1">
                    JSON Structured Records (Array of Objects)
                  </label>
                  <textarea
                    rows={8}
                    required
                    value={importRawJson}
                    onChange={(e) => setImportRawJson(e.target.value)}
                    placeholder={`[\n  {\n    "code": "MED-010",\n    "englishName": "Asta Chooranam",\n    "tamilName": "அஷ்ட சூரணம்",\n    "formulationType": "Chooranam",\n    "ingredients": "Chukku, Milagu, Thippili, Omam, Indhuppu",\n    "approvedIndications": "Loss of appetite, Indigestion"\n  }\n]`}
                    className="w-full p-3 font-mono text-xs border border-[#E6E9E3] rounded-xl bg-gray-50/50 focus:ring-2 focus:ring-[#16834A]/30"
                  />
                </div>

                <button
                  type="submit"
                  disabled={importing}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#103D2F] hover:bg-[#092C23] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-70"
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>{t('medicines.medicalDatabase.validateAndIngest')}</span>
                </button>
              </form>

              {importResult && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#103D2F]">
                    <CheckCircle2 className="w-4 h-4 text-[#16834A]" />
                    <span>{t('medicines.medicalDatabase.importCompleted')}</span>
                  </div>
                  <p className="mt-1 text-emerald-800">
                    Imported: {importResult.imported} items | Skipped: {importResult.skipped}
                  </p>
                  {importResult.errors?.length > 0 && (
                    <div className="mt-2 text-rose-700 font-mono text-[11px]">
                      Errors: {importResult.errors.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
