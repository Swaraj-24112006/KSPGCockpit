import React from 'react';
import { Kaizen } from '../../../types';
import { RotateCcw, RefreshCw, Download, Sun, Moon, Trophy, Crown, Database } from 'lucide-react';
import { formatIndianRupeesCompact } from '../../../utils';
import { cleanEmployeeName, Pre2026HistoricalRow } from './dashboardHelpers';

interface DashboardTopSectionProps {
  darkTheme: boolean;
  setDarkTheme: (v: boolean) => void;
  hasActiveFilters: boolean;
  handleResetAll: () => void;
  isLiveLoading: boolean;
  fetchRealTimeKaizens: () => void;
  handleDownloadPre2026Template: () => void;
  selectedYear: string;
  setSelectedYear: React.Dispatch<React.SetStateAction<string>>;
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  selectedPillar: string;
  setSelectedPillar: React.Dispatch<React.SetStateAction<string>>;
  selectedEmployee: string;
  setSelectedEmployee: React.Dispatch<React.SetStateAction<string>>;
  setInspectEmployeeModal: (v: string | null) => void;
  combinedYearlySeries: any[];
  top3EmployeeToppers: any[];
  minifactoryToppers: any[];
  top3RoiKaizens: Kaizen[];
  selectedStaticRow: Pre2026HistoricalRow | null;
  onSelectKaizen: (k: Kaizen) => void;
}

export function DashboardTopSection(props: DashboardTopSectionProps) {
  const {
    darkTheme, setDarkTheme, hasActiveFilters, handleResetAll,
    isLiveLoading, fetchRealTimeKaizens, handleDownloadPre2026Template,
    selectedYear, setSelectedYear, selectedDept, setSelectedDept,
    selectedPillar, setSelectedPillar, selectedEmployee, setSelectedEmployee,
    setInspectEmployeeModal, combinedYearlySeries, top3EmployeeToppers,
    minifactoryToppers, top3RoiKaizens, selectedStaticRow, onSelectKaizen,
  } = props;

  return (
    <>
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
                SFC
              </div>
              <div>
                <h1 className={`text-base sm:text-xl font-black tracking-tight uppercase ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                  Kaizen Continuous Improvement — Plant Toppers, YoY Baseline &amp; Drill-Down Suite
                </h1>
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

              {/* Real-Time Database Refresh / Live Sync Button */}
              <button
                type="button"
                onClick={fetchRealTimeKaizens}
                disabled={isLiveLoading}
                className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                title="Fetch latest real-time records from PostgreSQL database"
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
                title="Download CSV Template for Pre-2026 Static Data"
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
            {/* Year Slicer (Pre-2026 Static vs 2026 Live) */}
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
                  <span>{yr.rawYear}</span>
                </button>
              ))}
            </div>

            {/* Minifactory / Dept Slicer */}
            <div className="md:col-span-5 flex items-center gap-1 flex-wrap">
              <span className={`text-xs font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                Dept:
              </span>
              {['ALL', 'MF1', 'MF2', 'MF3', 'Machining', 'Maintenance', 'Quality'].map(dept => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept === selectedDept && dept !== 'ALL' ? 'ALL' : dept)}
                  className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                    selectedDept === dept
                      ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                      : darkTheme
                      ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#CBD5E1] hover:bg-slate-200'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>

            {/* PQCDSM Pillar Slicer */}
            <div className="md:col-span-3 flex items-center gap-1 flex-wrap justify-end">
              <span className={`text-xs font-black uppercase mr-1 ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                PQCDSM:
              </span>
              {['ALL', 'P', 'Q', 'C', 'D', 'S', 'M'].map(pil => (
                <button
                  key={pil}
                  type="button"
                  onClick={() => setSelectedPillar(pil === selectedPillar && pil !== 'ALL' ? 'ALL' : pil)}
                  className={`px-2 py-1 rounded-md border transition cursor-pointer ${
                    selectedPillar === pil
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
        </div>

        {/* ====================================================================
            2. PLANT TOPPERS & HALL OF FAME PODIUM (EMPLOYEE, MINIFACTORY & ROI)
           ==================================================================== */}
        <div className={`rounded-2xl border p-4 shadow-xs space-y-3 ${
          darkTheme
            ? 'bg-[#0B192C] border-slate-800'
            : 'bg-white border-[#CBD5E1] border-t-4 border-t-[#005EB8]'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5 border-slate-200">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#D97706]" />
              <h2 className={`text-sm font-black uppercase tracking-wider font-mono ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                Plant Kaizen Toppers Podium &amp; Hall of Fame (Click Any Topper to Filter or Inspect Full-Screen Dossier)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {selectedEmployee !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedEmployee('ALL')}
                  className="text-xs font-mono font-black px-2.5 py-1 rounded bg-[#005EB8] text-white cursor-pointer"
                >
                  Filtering by Topper: {selectedEmployee} ✕
                </button>
              )}
              <span className={`text-xs font-mono font-bold ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                Ranked by Implemented Kaizens &amp; Verified Cost Savings (₹)
              </span>
            </div>
          </div>

          {/* 5-Card Topper Podium Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Top 3 Employee Toppers (#1 Gold, #2 Silver, #3 Bronze) */}
            {top3EmployeeToppers.map((emp, idx) => {
              const isSelected = selectedEmployee === emp.name;
              const rankTitle =
                idx === 0 ? '🥇 #1 GOLD EMPLOYEE TOPPER' :
                idx === 1 ? '🥈 #2 SILVER EMPLOYEE TOPPER' :
                '🥉 #3 BRONZE EMPLOYEE TOPPER';

              const cardStyle = darkTheme
                ? idx === 0
                  ? 'bg-[#0F243C] border-amber-500/60'
                  : 'bg-[#0F243C] border-slate-700'
                : idx === 0
                ? 'bg-[#F8FAFC] border-[#051C2C] border-l-4 border-l-[#D97706]'
                : idx === 1
                ? 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#005EB8]'
                : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0D9488]';

              return (
                <div
                  key={emp.name}
                  className={`p-3.5 rounded-xl border transition flex flex-col justify-between ${cardStyle} ${
                    isSelected ? 'ring-2 ring-[#005EB8]' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs ${
                        idx === 0
                          ? 'bg-[#051C2C] text-[#FBBF24]'
                          : idx === 1
                          ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                          : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                      }`}>
                        {rankTitle}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#005EB8]">
                        {emp.dept}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 mt-2.5">
                      <div className={`w-10 h-10 rounded-xl font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-[#051C2C] text-[#FBBF24]'
                          : idx === 1
                          ? 'bg-[#005EB8] text-white'
                          : 'bg-[#0D9488] text-white'
                      }`}>
                        {emp.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <h3 className={`text-sm font-black truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                          {emp.name}
                        </h3>
                        <p className={`text-xs font-mono truncate ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                          {emp.area}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2">
                    <div className="flex items-end justify-between font-mono">
                      <div>
                        <span className="text-xs uppercase text-slate-400 block font-bold">Kaizens</span>
                        <span className={`text-base font-black tabular-nums ${darkTheme ? 'text-sky-400' : 'text-[#005EB8]'}`}>
                          {emp.total} ({emp.implemented} Impl)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs uppercase text-slate-400 block font-bold">Cost Saved</span>
                        <span className={`text-xs font-black tabular-nums ${darkTheme ? 'text-emerald-400' : 'text-[#0D9488]'}`}>
                          {formatIndianRupeesCompact(emp.savings)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedEmployee(prev => (prev === emp.name ? 'ALL' : emp.name))}
                        className={`flex-1 py-1 rounded text-xs font-mono font-bold border transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#005EB8] text-white border-[#005EB8]'
                            : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        {isSelected ? 'Filtered ✓' : 'Filter Board'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectEmployeeModal(emp.name)}
                        className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[#051C2C] hover:bg-slate-800 text-white transition cursor-pointer"
                        title="Open Full-Screen Contributor Dossier"
                      >
                        Full Dossier
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Card 4: #1 Minifactory / Zone Champion */}
            {minifactoryToppers[0] && (
              <div
                onClick={() => setSelectedDept(prev => (prev === minifactoryToppers[0].dept ? 'ALL' : minifactoryToppers[0].dept))}
                className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                  darkTheme
                    ? 'bg-[#0F243C] border-sky-500/40'
                    : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#051C2C]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#051C2C] text-white">
                      🏆 #1 ZONE TOPPER
                    </span>
                    <Crown className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <h3 className={`text-base font-black font-mono mt-2 ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                    {minifactoryToppers[0].dept} Champion
                  </h3>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-end justify-between font-mono">
                  <div>
                    <span className="text-xs uppercase text-slate-400 block font-bold">Zone Output</span>
                    <span className="text-base font-black text-[#005EB8] tabular-nums">
                      {minifactoryToppers[0].total} Sheets
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs uppercase text-slate-400 block font-bold">Total Savings</span>
                    <span className="text-xs font-black text-[#0D9488] tabular-nums">
                      {formatIndianRupeesCompact(minifactoryToppers[0].savings)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Card 5: Top 3 Highest Cost-Saving ROI Kaizen Sheets */}
            <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
              darkTheme ? 'bg-[#0F243C] border-slate-700' : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0284C7]'
            }`}>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]">
                    💎 TOP 3 ROI KAIZENS
                  </span>
                  <span className="text-xs font-mono text-slate-400">Click to Open Full Screen</span>
                </div>
                <div className="space-y-1.5">
                  {top3RoiKaizens.map((k, idx) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => onSelectKaizen(k)}
                      className={`w-full text-left px-2 py-1 rounded border text-xs font-mono flex items-center justify-between gap-2 transition cursor-pointer ${
                        darkTheme
                          ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                          : 'bg-white hover:bg-slate-100 border-[#E2E8F0] text-[#051C2C]'
                      }`}
                    >
                      <span className="truncate font-bold">
                        #{idx + 1} {k.srNo} · {cleanEmployeeName(k.ideaBy)}
                      </span>
                      <span className="font-black text-[#0D9488] shrink-0 tabular-nums">
                        {formatIndianRupeesCompact(k.costSave || 0)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Banner when Pre-2026 Static Historical Year is selected */}
        {selectedStaticRow && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs font-mono shadow-2xs">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Historical Static Baseline Mode ({selectedStaticRow.year}):</strong> Displaying archived baseline records ({selectedStaticRow.totalImplemented} Kaizens, ₹{Number((selectedStaticRow.costSavedINR / 100000).toFixed(1))}L savings, Top Contributor: {selectedStaticRow.topContributor}). Switch to <strong>2026</strong> or <strong>ALL</strong> to inspect real-time database entries.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedYear('2026')}
              className="text-xs font-bold text-amber-800 underline hover:text-amber-950 cursor-pointer ml-3 shrink-0"
            >
              Switch to 2026 Live Data &rarr;
            </button>
          </div>
        )}
    </>
  );
}
