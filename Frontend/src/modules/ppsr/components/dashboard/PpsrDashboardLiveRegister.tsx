import React from 'react';
import { PpsrReport } from '../../../../types';
import { Eye, Compass } from 'lucide-react';
import { formatIndianRupees } from '../../../../utils';
import { PowerBiVisualCard } from '../../../../dashboard/common/SfcPowerBiShared';
import {
  cleanLeaderName,
  shortPlantName,
  getEffectiveOpeningDateStr,
  getEffectiveClosingDateStr,
  formatShortDateLabel,
  getReportSavings
} from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardLiveRegisterProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  selectedReport: PpsrReport | null;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
  onNavigateToTab?: (tab: 'dashboard' | 'initiate' | 'drafts' | 'meeting' | 'cft-awards' | 'register') => void;
}

export const PpsrDashboardLiveRegister: React.FC<PpsrDashboardLiveRegisterProps> = ({
  data,
  analytics,
  selectedReport,
  onSelectReport,
  onInspectReport,
  onPresentReport,
  onNavigateToTab
}) => {
  const { darkTheme, selectedYear } = data;
  const { filteredReports, isPre2026YearSelected } = analytics;

  return (
    <PowerBiVisualCard
      darkTheme={darkTheme}
      title="9. Live PPSR 8D Drill-Through Register (Click Any Row to Select or Inspect Full-Screen 8D Sheet)"
      badge={`${filteredReports.length} LIVE 8D REPORTS`}
      accentColor="indigo"
      headerRight={
        onNavigateToTab && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigateToTab('initiate')}
              className="px-2.5 py-1 rounded text-xs font-mono font-bold bg-[#0D9488] hover:bg-[#0F766E] text-white cursor-pointer transition"
            >
              + Initiate 8D
            </button>
          </div>
        )
      }
    >
      {(isExpanded) => (
        <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
          <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
            <thead>
              <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>PPSR ID</th>
                <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Problem Title &amp; Component</th>
                <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Project Leader</th>
                <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Plant / Station</th>
                <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Defect % (Before â†’ After)</th>
                <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right`}>Annualized Saved</th>
                <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Status</th>
                <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Opened / Closed</th>
                <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filteredReports.map(r => {
                const isCurrent = selectedReport?.id === r.id;
                const rowSavings = getReportSavings(r);
                const hasDefect = typeof r.pctBefore === 'number' || typeof r.pctAfter === 'number';
                return (
                  <tr
                    key={r.id}
                    onClick={() => onSelectReport(r)}
                    className={`cursor-pointer transition ${
                      isCurrent
                        ? darkTheme
                          ? 'bg-sky-950/50'
                          : 'bg-[#EFF6FF]'
                        : darkTheme
                        ? 'hover:bg-slate-800/60'
                        : 'hover:bg-[#EFF6FF]/60'
                    }`}
                  >
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-black text-[#005EB8] whitespace-nowrap`}>{r.ppsrNo}</td>
                    <td className={`${isExpanded ? 'py-3.5 px-4 max-w-2xl' : 'py-2.5 px-3 max-w-md'} font-sans font-semibold truncate`}>
                      {r.title || 'Untitled PPSR'}
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-bold whitespace-nowrap`}>
                      {cleanLeaderName(r.projectLeader || r.leadOwner)}
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} whitespace-nowrap`}>
                      <span className="font-bold">{shortPlantName(r.plant)}</span>
                      {r.lineStation && <span className="text-slate-400"> Â· {r.lineStation}</span>}
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                      {hasDefect ? (
                        <>
                          <span className="text-rose-600 font-bold">
                            {r.pctBefore !== undefined ? `${r.pctBefore}%` : 'â€”'}
                          </span>
                          <span className="mx-1 text-slate-400">â†’</span>
                          <span className="text-[#0D9488] font-black">
                            {r.pctAfter !== undefined ? `${r.pctAfter}%` : 'â€”'}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Pending Audit</span>
                      )}
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right font-black tabular-nums whitespace-nowrap ${
                      rowSavings > 0 ? 'text-[#0D9488]' : 'text-slate-400'
                    }`}>
                      {rowSavings > 0 ? formatIndianRupees(rowSavings) : 'â‚¹0'}
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                      <span className={`px-2 py-0.5 rounded-xs ${isExpanded ? 'text-xs' : 'text-xs'} font-black uppercase ${
                        r.status === 'Closed'
                          ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                          : r.status === 'In-Progress'
                            ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                            : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                      }`}>
                        {r.status}
                      </span>
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap text-xs font-mono`}>
                      <div className="font-bold text-[#005EB8]">
                        O: {formatShortDateLabel(getEffectiveOpeningDateStr(r))}
                      </div>
                      <div className={r.status === 'Closed' ? 'font-bold text-[#0F766E]' : 'text-slate-400'}>
                        {r.status === 'Closed'
                          ? `C: ${formatShortDateLabel(getEffectiveClosingDateStr(r))}`
                          : 'C: Pending'}
                      </div>
                    </td>
                    <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                      <div className="inline-flex items-center gap-1.5">
                        {onInspectReport && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectReport(r);
                            }}
                            className={`${isExpanded ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-xs'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold inline-flex items-center gap-1 cursor-pointer`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>8D Sheet</span>
                          </button>
                        )}
                        {onPresentReport && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPresentReport(r);
                            }}
                            className={`${isExpanded ? 'px-3 py-1.5 text-xs' : 'px-2 py-1 text-xs'} rounded bg-[#005EB8] hover:bg-[#004C97] text-white font-bold inline-flex items-center gap-1 cursor-pointer`}
                          >
                            <Compass className="w-3 h-3" />
                            <span>Present</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredReports.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    {isPre2026YearSelected
                      ? `Pre-2026 static year (${selectedYear}) selected. Switch to ALL or 2026 Live to inspect live PostgreSQL 8D reports.`
                      : 'No live 8D reports match the active filter combination.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </PowerBiVisualCard>
  );
};
