import React from 'react';
import {
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  Download,
  Sun,
  Moon
} from 'lucide-react';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardRibbonProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardRibbon: React.FC<PpsrDashboardRibbonProps> = ({ data, analytics }) => {
  const {
    darkTheme,
    setDarkTheme,
    isLiveLoading,
    syncError,
    fetchRealTimeReports,
    templateToast,
    selectedYear,
    setSelectedYear,
    selectedPlant,
    setSelectedPlant,
    selected6MPillar,
    setSelected6MPillar,
    handleDownloadPre2026Template,
    hasActiveFilters,
    handleResetAll
  } = data;

  const {
    combinedYearlySeries,
    plantOptions,
    isPre2026YearSelected,
    selectedStaticRow
  } = analytics;

  return (
    <>
      {/* Toast Notification for CSV Download / Import */}
      {templateToast && (
        <div className="fixed top-4 right-4 z-[10000] bg-[#051C2C] text-white border-l-4 border-l-[#0D9488] px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-mono font-bold">
          <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
          <span>{templateToast}</span>
        </div>
      )}

      {/* ====================================================================
          1. EXECUTIVE COMMAND RIBBON & GLOBAL SLICER BAR
         ==================================================================== */}
      <div className={`rounded-2xl border p-4 shadow-xs space-y-3.5 ${
        darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] border-t-4 border-t-[#051C2C]'
      }`}>
        {/* Top Title Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b pb-3 border-slate-200">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#051C2C] text-white flex items-center justify-center font-black font-mono text-sm shrink-0 shadow-xs">
              8D
            </div>
            <div>
              <h1 className={`text-base sm:text-xl font-black tracking-tight uppercase ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                PPSR 8D Problem Solving — Plant Toppers, YoY Baseline &amp; Root-Cause Drill-Down Suite
              </h1>
              {syncError && (
                <span className="text-xs font-mono font-bold text-rose-600">
                  ({syncError})
                </span>
              )}
            </div>
          </div>

          {/* Right Command Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetAll}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-black bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1.5 cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            )}

            {/* Live PostgreSQL Sync Button */}
            <button
              type="button"
              onClick={fetchRealTimeReports}
              disabled={isLiveLoading}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition shadow-2xs ${
                darkTheme
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
              title="Fetch latest live PPSR records from PostgreSQL database"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#0D9488] ${isLiveLoading ? 'animate-spin' : ''}`} />
              <span>{isLiveLoading ? 'Syncing...' : 'Live Sync'}</span>
            </button>

            {/* Quick 1-Click CSV Download */}
            <button
              type="button"
              onClick={handleDownloadPre2026Template}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                darkTheme
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#051C2C] hover:bg-slate-100'
              }`}
              title="Download CSV Template for Pre-2026 Static PPSR Data"
            >
              <Download className="w-3.5 h-3.5 text-[#005EB8]" />
              <span>Download CSV Template</span>
            </button>

            {/* Light / Dark Theme Switcher */}
            <button
              type="button"
              onClick={() => setDarkTheme(!darkTheme)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border flex items-center gap-1.5 cursor-pointer transition ${
                darkTheme
                  ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                  : 'bg-white border-[#CBD5E1] text-[#051C2C] hover:bg-slate-100'
              }`}
            >
              {darkTheme ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#051C2C]" />}
              <span>{darkTheme ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Global Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs font-mono">
          {/* Year Slicer (Pre-2026 Static vs 2026+ Live) */}
          <div className="md:col-span-4 flex items-center gap-1 flex-wrap">
            <span className={`text-xs font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
              Year:
            </span>
            <button
              type="button"
              onClick={() => setSelectedYear('ALL')}
              className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                selectedYear === 'ALL'
                  ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                  : darkTheme
                  ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                  : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
              }`}
            >
              ALL
            </button>
            {combinedYearlySeries.map(yr => (
              <button
                key={yr.rawYear}
                type="button"
                onClick={() => setSelectedYear(yr.rawYear === selectedYear ? 'ALL' : yr.rawYear)}
                className={`px-2 py-1 rounded-md border transition cursor-pointer flex items-center gap-1 ${
                  selectedYear === yr.rawYear
                    ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                    : yr.isLive
                    ? darkTheme
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                      : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] font-bold'
                    : darkTheme
                    ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                }`}
              >
                <span>{yr.isLive ? `${yr.rawYear} Live` : yr.rawYear}</span>
              </button>
            ))}
          </div>

          {/* Plant Zone Slicer */}
          <div className="md:col-span-4 flex items-center gap-1 flex-wrap">
            <span className={`text-xs font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
              Plant:
            </span>
            {plantOptions.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setSelectedPlant(p === selectedPlant && p !== 'ALL' ? 'ALL' : p)}
                className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                  selectedPlant === p
                    ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                    : darkTheme
                    ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* 6M Ishikawa Pillar Slicer */}
          <div className="md:col-span-4 flex items-center gap-1 flex-wrap md:justify-end">
            <span className={`text-xs font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
              6M Cause:
            </span>
            {['ALL', 'Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'].map(pil => (
              <button
                key={pil}
                type="button"
                onClick={() => setSelected6MPillar(pil === selected6MPillar && pil !== 'ALL' ? 'ALL' : pil)}
                className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                  selected6MPillar === pil
                    ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                    : darkTheme
                    ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                }`}
              >
                {pil}
              </button>
            ))}
          </div>
        </div>

        {isPre2026YearSelected && selectedStaticRow && (
          <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-[#005EB8]">
            <span>
              Showing <strong>Pre-2026 Historical Static Baseline ({selectedStaticRow.year})</strong> — {selectedStaticRow.totalClosed} closed 8Ds · Top Solver: <strong>{selectedStaticRow.topProblemSolver}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedYear('ALL')}
              className="px-3 py-1 rounded-lg bg-[#051C2C] text-white text-xs font-black uppercase cursor-pointer self-start sm:self-auto"
            >
              Switch to All / 2026 Live DB
            </button>
          </div>
        )}
      </div>
    </>
  );
};
