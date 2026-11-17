'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Users,
  BookOpen,
  Sparkles,
  Activity,
  ClipboardList,
  X,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { ApiClient } from '@/lib/api';
import { useTranslation } from '@/i18n/LanguageContext';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const { t, isTamil } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    patients: any[];
    diseases: any[];
    medicines: any[];
    symptoms: any[];
    consultations: any[];
    total: number;
  }>({
    patients: [],
    diseases: [],
    medicines: [],
    symptoms: [],
    consultations: [],
    total: 0,
  });

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
      setResults({ patients: [], diseases: [], medicines: [], symptoms: [], consultations: [], total: 0 });
    }
  }, [isOpen]);

  // Global ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced live search
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults({ patients: [], diseases: [], medicines: [], symptoms: [], consultations: [], total: 0 });
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const data = await ApiClient.search.query(query.trim());
        setResults(data);
      } catch (err) {
        console.error('Search query failed:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (url: string) => {
    onClose();
    router.push(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center border-b border-gray-100 px-4 py-3 bg-[#FBFBFA]">
          <Search className="w-5 h-5 text-[#16834A] shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('topbar.searchPlaceholder')}
            className={`w-full bg-transparent text-sm font-medium text-gray-900 placeholder-gray-400 focus:outline-none ${isTamil ? 'font-tamil' : ''}`}
          />
          {loading && <Loader2 className="w-4 h-4 text-emerald-600 animate-spin mr-2" />}
          {query && !loading && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-full text-gray-400 hover:text-gray-600 mr-2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2 py-1 text-[11px] font-semibold text-gray-500 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {query.trim().length >= 2 && !loading && results.total === 0 && (
            <div className="py-12 text-center text-gray-400">
              <Search className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <p className="text-sm font-semibold text-gray-700">{t('common.noRecords')}</p>
              <p className="text-xs text-gray-400 mt-1">Try searching by patient code (e.g. P-1045), disease name, or medicine</p>
            </div>
          )}

          {/* Patients Section */}
          {results.patients.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-2 text-xs font-bold uppercase tracking-wider text-[#16834A]">
                <Users className="w-3.5 h-3.5" />
                <span>{t('nav.patients')} ({results.patients.length})</span>
              </div>
              <div className="space-y-1">
                {results.patients.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelect(`/patients/${p.id}`)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-emerald-50/60 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-[#103D2F] bg-emerald-100/60 px-2 py-0.5 rounded">
                        {p.patientCode}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-gray-900 group-hover:text-[#16834A]">
                          {p.fullName}
                        </span>
                        <span className="text-[11px] text-gray-400 ml-2">
                          {p.age}y / {p.gender} • {p.currentCondition || p.phone}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#16834A] group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Diseases Section */}
          {results.diseases.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-2 text-xs font-bold uppercase tracking-wider text-amber-700">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t('nav.diseases')} ({results.diseases.length})</span>
              </div>
              <div className="space-y-1">
                {results.diseases.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => handleSelect('/medical-database/diseases')}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-amber-50/60 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                        {d.code}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-gray-900 group-hover:text-amber-800">
                          {d.englishName}
                        </span>
                        <span className="text-[11px] text-gray-500 font-serif ml-2">
                          ({d.tamilName})
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-amber-700 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Medicines Section */}
          {results.medicines.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('nav.medicines')} ({results.medicines.length})</span>
              </div>
              <div className="space-y-1">
                {results.medicines.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => handleSelect('/medical-database/medicines')}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-teal-50/60 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-teal-900 bg-teal-100 px-2 py-0.5 rounded">
                        {m.code}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-gray-900 group-hover:text-teal-800">
                          {m.englishName}
                        </span>
                        <span className="text-[11px] text-gray-500 font-serif ml-2">
                          ({m.tamilName}) • {m.formulationType}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-teal-700 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Symptoms Section */}
          {results.symptoms.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-2 text-xs font-bold uppercase tracking-wider text-rose-700">
                <Activity className="w-3.5 h-3.5" />
                <span>{t('nav.symptoms')} ({results.symptoms.length})</span>
              </div>
              <div className="space-y-1">
                {results.symptoms.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleSelect('/medical-database/symptoms')}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-rose-50/60 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-rose-900 bg-rose-100 px-2 py-0.5 rounded">
                        {s.code}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-gray-900 group-hover:text-rose-800">
                          {s.englishName}
                        </span>
                        <span className="text-[11px] text-gray-500 font-serif ml-2">
                          ({s.tamilName})
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-rose-700 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Consultations Section */}
          {results.consultations.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <ClipboardList className="w-3.5 h-3.5" />
                <span>{t('nav.consultation')} ({results.consultations.length})</span>
              </div>
              <div className="space-y-1">
                {results.consultations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSelect(`/consultations/${c.id}`)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-indigo-50/60 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-indigo-900 bg-indigo-100 px-2 py-0.5 rounded">
                        {c.patientCode}
                      </span>
                      <div>
                        <span className="text-xs font-semibold text-gray-900 group-hover:text-indigo-800">
                          {c.patientName}
                        </span>
                        <span className="text-[11px] text-gray-500 ml-2">
                          {c.condition} • {c.date}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-indigo-700 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {!query && (
            <div className="py-6 text-center text-gray-400">
              <p className="text-xs font-medium text-gray-500">Quick Navigation</p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] text-gray-600 font-mono">P-1045</span>
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] text-gray-600">Meena Devi</span>
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] text-gray-600">Amavatham</span>
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-[11px] text-gray-600">Kabhasura Kudineer</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 border border-gray-200 rounded bg-white text-[10px] font-mono mr-1">↑↓</kbd>
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 border border-gray-200 rounded bg-white text-[10px] font-mono mr-1">↵</kbd>
              Open
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 border border-gray-200 rounded bg-white text-[10px] font-mono mr-1">Esc</kbd>
              Close
            </span>
          </div>
          <span className="font-mono text-[10px] text-emerald-800">Siddha Global Search</span>
        </div>
      </div>
    </div>
  );
}

