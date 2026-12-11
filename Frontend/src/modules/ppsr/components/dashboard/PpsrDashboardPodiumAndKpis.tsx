import React from 'react';
import { PpsrReport } from '../../../../types';
import {
  Trophy,
  Crown,
  FileSpreadsheet,
  CheckCircle2,
  IndianRupee,
  TrendingDown,
  Clock,
  Award
} from 'lucide-react';
import { formatIndianRupeesCompact } from '../../../../utils';
import { cleanLeaderName, getReportSavings } from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardPodiumAndKpisProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
}

export const PpsrDashboardPodiumAndKpis: React.FC<PpsrDashboardPodiumAndKpisProps> = ({
  data,
  analytics,
  onSelectReport,
  onInspectReport
}) => {
  const {
    darkTheme,
    selectedYear,
    selectedLeader,
    setSelectedLeader,
    selectedStatus,
    setSelectedStatus,
    setSelectedPlant,
    setInspectLeaderModal
  } = data;

  const {
    isPre2026YearSelected,
    selectedStaticRow,
    top3LeaderToppers,
    top3RoiReports,
    plantZoneToppers,
    totalCount,
    closedCount,
    openCount,
    inProgressCount,
    activeCount,
    closureRatePct,
    costedReports,
    totalSavings,
    avgSavingsPerReport,
    avgBeforeDefectPct,
    avgAfterDefectPct,
    defectReductionPct,
    stdVerifiedCount,
    stdLoggedCount,
    readAcrossCount,
    stdCompliancePct
  } = analytics;

  return (
    <>
      {/* ====================================================================
          2. PLANT PPSR TOPPERS & HALL OF FAME PODIUM (LEADERS, ZONES & ROI)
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
              Plant 8D Problem-Solver Toppers Podium &amp; Hall of Fame (Click Any Topper to Filter or Inspect Full-Screen Dossier)
            </h2>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedLeader !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedLeader('ALL')}
                className="text-xs font-mono font-black px-2.5 py-1 rounded bg-[#005EB8] text-white cursor-pointer"
              >
                Filtering by Topper: {selectedLeader} âœ•
              </button>
            )}
            {selectedStatus !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedStatus('ALL')}
                className="text-xs font-mono font-black px-2.5 py-1 rounded bg-[#0D9488] text-white cursor-pointer"
              >
                Status: {selectedStatus} âœ•
              </button>
            )}
            <span className={`text-xs font-mono font-bold ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
              Ranked by Closed 8Ds, Active Leads &amp; Verified Annual Savings (â‚¹)
            </span>
          </div>
        </div>

        {/* 5-Card Topper Podium Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Top 3 Problem Solver Toppers (#1 Gold, #2 Silver, #3 Bronze) */}
          {top3LeaderToppers.map((ldr, idx) => {
            const isSelected = selectedLeader === ldr.name;
            const rankTitle =
              idx === 0 ? 'ðŸ¥‡ #1 GOLD 8D TOPPER' :
              idx === 1 ? 'ðŸ¥ˆ #2 SILVER 8D TOPPER' :
              'ðŸ¥‰ #3 BRONZE 8D TOPPER';

            const cardStyle = darkTheme
              ? idx === 0
                ? 'bg-[#0F243C] border-amber-500/60'
                : 'bg-[#0F243C] border-slate-700'
              : idx === 0
              ? 'bg-[#F8FAFC] border-[#051C2C] border-l-4 border-l-[#D97706]'
              : idx === 1
              ? 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#005EB8]'
              : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0D9488]';

            const rejSummary =
              ldr.beforePct !== null && ldr.afterPct !== null
                ? `${ldr.beforePct}% â†’ ${ldr.afterPct}% Rej`
                : 'Defect % Pending';

            return (
              <div
                key={ldr.name}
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
                    <span className="text-xs font-mono font-bold text-[#005EB8] truncate max-w-[90px]" title={ldr.cft}>
                      {ldr.cft}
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
                      {ldr.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className={`text-sm font-black truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                        {ldr.name}
                      </h3>
                      <p className={`text-xs font-mono truncate ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                        {ldr.plant} Â· {rejSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2">
                  <div className="flex items-end justify-between font-mono">
                    <div>
                      <span className="text-xs uppercase text-slate-400 block font-bold">8D Reports</span>
                      <span className={`text-base font-black tabular-nums ${darkTheme ? 'text-sky-400' : 'text-[#005EB8]'}`}>
                        {ldr.total} ({ldr.closed} Closed)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs uppercase text-slate-400 block font-bold">Annual Saved</span>
                      <span className={`text-xs font-black tabular-nums ${darkTheme ? 'text-emerald-400' : 'text-[#0D9488]'}`}>
                        {formatIndianRupeesCompact(ldr.savings)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                      className={`flex-1 py-1 rounded text-xs font-mono font-bold border transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#005EB8] text-white border-[#005EB8]'
                          : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                      }`}
                    >
                      {isSelected ? 'Filtered âœ“' : 'Filter Board'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectLeaderModal(ldr.name)}
                      className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[#051C2C] hover:bg-slate-800 text-white transition cursor-pointer"
                      title="Open Full-Screen Problem Solver Dossier"
                    >
                      Full Dossier
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {top3LeaderToppers.length === 0 && (
            <div className={`lg:col-span-3 p-4 rounded-xl border flex items-center justify-center text-xs font-mono ${
              darkTheme ? 'bg-[#0F243C] border-slate-700 text-slate-400' : 'bg-[#F8FAFC] border-[#CBD5E1] text-slate-500'
            }`}>
              {isPre2026YearSelected && selectedStaticRow
                ? `Pre-2026 Top Solver (${selectedStaticRow.year}): ${selectedStaticRow.topProblemSolver} (${selectedStaticRow.activeLeaders} active leaders)`
                : 'No named project leaders match the active filters.'}
            </div>
          )}

          {/* Card 4: #1 Plant Zone Champion */}
          {plantZoneToppers[0] ? (
            <div
              onClick={() => !selectedStaticRow && setSelectedPlant(prev => (prev === plantZoneToppers[0].plant ? 'ALL' : plantZoneToppers[0].plant))}
              className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                darkTheme
                  ? 'bg-[#0F243C] border-sky-500/40'
                  : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#051C2C]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#051C2C] text-white">
                    ðŸ† #1 PLANT TOPPER
                  </span>
                  <Crown className="w-4 h-4 text-[#D97706]" />
                </div>
                <h3 className={`text-base font-black font-mono mt-2 truncate ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`} title={plantZoneToppers[0].plant}>
                  {plantZoneToppers[0].plant}
                </h3>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-end justify-between font-mono">
                <div>
                  <span className="text-xs uppercase text-slate-400 block font-bold">Zone 8Ds</span>
                  <span className="text-base font-black text-[#005EB8] tabular-nums">
                    {plantZoneToppers[0].total} Reports
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs uppercase text-slate-400 block font-bold">Annual Savings</span>
                  <span className="text-xs font-black text-[#0D9488] tabular-nums">
                    {formatIndianRupeesCompact(plantZoneToppers[0].savings)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className={`p-3.5 rounded-xl border flex items-center justify-center text-xs font-mono ${
              darkTheme ? 'bg-[#0F243C] border-slate-700 text-slate-400' : 'bg-[#F8FAFC] border-[#CBD5E1] text-slate-500'
            }`}>
              No plant data in scope
            </div>
          )}

          {/* Card 5: Top 3 Highest Cost-Saving ROI 8D Reports */}
          <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
            darkTheme ? 'bg-[#0F243C] border-slate-700' : 'bg-[#F8FAFC] border-[#CBD5E1] border-l-4 border-l-[#0284C7]'
          }`}>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]">
                  ðŸ’Ž TOP 3 ROI 8D REPORTS
                </span>
                <span className="text-xs font-mono text-slate-400">Audited Savings</span>
              </div>
              {top3RoiReports.length > 0 ? (
                <div className="space-y-1.5">
                  {top3RoiReports.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onSelectReport(r);
                        if (onInspectReport) onInspectReport(r);
                      }}
                      className={`w-full text-left px-2 py-1 rounded border text-xs font-mono flex items-center justify-between gap-2 transition cursor-pointer ${
                        darkTheme
                          ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                          : 'bg-white hover:bg-slate-100 border-[#E2E8F0] text-[#051C2C]'
                      }`}
                    >
                      <span className="truncate font-bold">
                        #{idx + 1} {r.ppsrNo} Â· {cleanLeaderName(r.projectLeader || r.leadOwner)}
                      </span>
                      <span className="font-black text-[#0D9488] shrink-0 tabular-nums">
                        {formatIndianRupeesCompact(getReportSavings(r))}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-mono text-slate-400 py-3 leading-relaxed">
                  No audited cost savings logged in active scope yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          3. 6 EXECUTIVE KPI SCORECARDS (100% REAL POSTGRESQL VALUES)
         ==================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#051C2C] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#005EB8]">
              {selectedStaticRow ? `${selectedStaticRow.year} 8D PPSRs` : 'Live 8D PPSRs'}
            </span>
            <FileSpreadsheet className="w-4 h-4 text-[#051C2C] dark:text-sky-400" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-black font-mono tabular-nums">{totalCount}</span>
            <span className="text-xs font-mono font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#99F6E4] px-1.5 py-0.5 rounded-xs">
              {selectedStaticRow ? 'Static Yoy' : (selectedYear === 'ALL' ? 'Live DB' : selectedYear)}
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#005EB8] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#005EB8]">Closed &amp; Proven</span>
            <CheckCircle2 className="w-4 h-4 text-[#005EB8]" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-black font-mono text-[#005EB8] tabular-nums">{closedCount}</span>
            <span className="text-xs font-mono font-bold text-[#051C2C] dark:text-slate-200">{closureRatePct}% Rate</span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#005EB8] rounded-full transition-all" style={{ width: `${closureRatePct}%` }} />
          </div>
        </div>

        {/* KPI 3 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0D9488] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#0D9488]">Annualized Savings</span>
            <IndianRupee className="w-4 h-4 text-[#0D9488]" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-xl font-black font-mono text-[#0D9488] tabular-nums">
              {formatIndianRupeesCompact(totalSavings)}
            </span>
            <span className="text-xs font-mono font-bold text-[#475569]">
              {selectedStaticRow ? 'Per Annum' : `${costedReports.length} Costed`}
            </span>
          </div>
          <div className="mt-2 text-xs font-mono text-[#475569] flex justify-between">
            <span>Avg / Saved 8D:</span>
            <span className="font-bold text-[#051C2C] dark:text-slate-200">{formatIndianRupeesCompact(avgSavingsPerReport)}</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0284C7] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#0284C7]">Defect Reduction</span>
            <TrendingDown className="w-4 h-4 text-[#0284C7]" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-base sm:text-lg font-black font-mono text-[#051C2C] dark:text-white tabular-nums">
              {avgBeforeDefectPct !== null && avgAfterDefectPct !== null
                ? `${avgBeforeDefectPct}% â†’ ${avgAfterDefectPct}%`
                : avgAfterDefectPct !== null
                  ? `${avgAfterDefectPct}% Rej`
                  : 'Awaiting Audit'}
            </span>
            <span className="text-xs font-mono font-bold text-[#0D9488]">
              {defectReductionPct > 0 ? `-${defectReductionPct}%` : 'Target â‰¤0.5%'}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#0284C7] rounded-full transition-all" style={{ width: `${defectReductionPct}%` }} />
          </div>
        </div>

        {/* KPI 5 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#D97706] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#D97706]">Active Investigations</span>
            <Clock className="w-4 h-4 text-[#D97706]" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-black font-mono text-[#D97706] tabular-nums">{activeCount}</span>
            <span className="text-xs font-mono font-bold text-[#475569]">
              {openCount} Open Â· {inProgressCount} In-Prog
            </span>
          </div>
          <div className="mt-2 text-xs font-mono text-[#475569] flex justify-between">
            <span>Active Share:</span>
            <span className="font-bold text-[#051C2C] dark:text-slate-200">{totalCount > 0 ? 100 - closureRatePct : 0}%</span>
          </div>
        </div>

        {/* KPI 6 */}
        <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#1E40AF] ${
          darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black uppercase text-[#1E40AF]">MF Std &amp; Read-Across</span>
            <Award className="w-4 h-4 text-[#1E40AF]" />
          </div>
          <div className="flex items-baseline justify-between mt-1.5">
            <span className="text-2xl font-black font-mono text-[#1E40AF] tabular-nums">{stdCompliancePct}%</span>
            <span className="text-xs font-mono font-bold text-[#475569]">
              Std {stdVerifiedCount}/{totalCount}
            </span>
          </div>
          <div className="mt-2 text-xs font-mono text-[#475569] flex justify-between">
            <span>Logged {stdLoggedCount} Â· Yokoten:</span>
            <span className="font-bold text-[#051C2C] dark:text-slate-200">{readAcrossCount}</span>
          </div>
        </div>
      </div>
    </>
  );
};
