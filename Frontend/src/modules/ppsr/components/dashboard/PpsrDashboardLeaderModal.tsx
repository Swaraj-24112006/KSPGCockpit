import React from 'react';
import { PpsrReport } from '../../../../types';
import { X } from 'lucide-react';
import { formatIndianRupees } from '../../../../utils';
import { shortPlantName, getReportSavings } from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardLeaderModalProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
}

export const PpsrDashboardLeaderModal: React.FC<PpsrDashboardLeaderModalProps> = ({
  data,
  analytics,
  onSelectReport,
  onInspectReport
}) => {
  const { setInspectLeaderModal, setSelectedLeader } = data;
  const { inspectedLeaderObj } = analytics;

  if (!inspectedLeaderObj) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-[#051C2C]/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl w-[96vw] max-w-[96vw] h-[94vh] max-h-[94vh] shadow-2xl border border-[#CBD5E1] flex flex-col overflow-hidden text-[#051C2C]">
        {/* Top Bar */}
        <div className="bg-[#051C2C] text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#005EB8] text-white font-mono font-black text-base flex items-center justify-center">
              {inspectedLeaderObj.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                  PLANT RANK #{inspectedLeaderObj.rank} 8D TOPPER
                </span>
                <span className="text-xs font-mono text-sky-300">
                  Plant: {inspectedLeaderObj.plant} Â· {inspectedLeaderObj.cft}
                </span>
              </div>
              <h2 className="text-lg font-black uppercase tracking-tight mt-0.5">
                {inspectedLeaderObj.name} â€” 8D Problem-Solving Portfolio
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInspectLeaderModal(null)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#F4F6F9]">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#051C2C]">
              <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Plant Rank</span>
              <span className="text-3xl font-black font-mono text-[#051C2C] mt-1 block">#{inspectedLeaderObj.rank}</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#005EB8]">
              <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Total 8D Reports Led</span>
              <span className="text-3xl font-black font-mono text-[#005EB8] mt-1 block">
                {inspectedLeaderObj.total} <span className="text-sm text-slate-400">({inspectedLeaderObj.closed} Closed)</span>
              </span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#0D9488]">
              <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Avg Defect Reduction</span>
              <span className="text-2xl font-black font-mono text-[#0D9488] mt-1 block">
                {inspectedLeaderObj.beforePct !== null && inspectedLeaderObj.afterPct !== null
                  ? `${inspectedLeaderObj.beforePct}% â†’ ${inspectedLeaderObj.afterPct}%`
                  : 'Pending Audit'}
              </span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-[#CBD5E1] border-t-4 border-t-[#D97706]">
              <span className="text-xs font-mono font-bold uppercase text-[#475569] block">Total Annualized Savings</span>
              <span className="text-2xl font-black font-mono text-[#0D9488] mt-1 block">
                {formatIndianRupees(inspectedLeaderObj.savings)}
              </span>
            </div>
          </div>

          {/* Submitted 8D Cards */}
          <div className="bg-white rounded-xl border border-[#CBD5E1] p-5 space-y-4">
            <h3 className="text-xs font-black uppercase font-mono text-[#051C2C] border-b border-slate-200 pb-2">
              8D Problem-Solving Reports Led by {inspectedLeaderObj.name} (Click Any Card to Open Full 8D Sheet)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inspectedLeaderObj.reportList.map(r => (
                <div
                  key={r.id}
                  onClick={() => {
                    setInspectLeaderModal(null);
                    onSelectReport(r);
                    if (onInspectReport) onInspectReport(r);
                  }}
                  className="p-4 rounded-xl border border-[#CBD5E1] hover:border-[#005EB8] bg-[#F8FAFC] hover:bg-white transition cursor-pointer flex flex-col justify-between space-y-3 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-black text-[#005EB8]">{r.ppsrNo}</span>
                      <span className="text-xs font-mono font-black text-[#0D9488]">
                        {formatIndianRupees(getReportSavings(r))} / yr
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-[#051C2C] mt-1">{r.title}</h4>
                    <p className="text-xs text-[#475569] mt-1 line-clamp-2">{r.problemStatement}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                    <span>{shortPlantName(r.plant)}{r.lineStation ? ` Â· ${r.lineStation}` : ''}</span>
                    <span className="font-bold text-[#051C2C] underline">Inspect 8D Sheet â†’</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-[#CBD5E1] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedLeader(inspectedLeaderObj.name);
              setInspectLeaderModal(null);
            }}
            className="px-4 py-2 rounded-xl bg-[#005EB8] text-white text-xs font-mono font-black cursor-pointer"
          >
            Filter Dashboard by {inspectedLeaderObj.name}
          </button>
          <button
            type="button"
            onClick={() => setInspectLeaderModal(null)}
            className="px-4 py-2 rounded-xl bg-[#051C2C] text-white text-xs font-mono font-bold cursor-pointer"
          >
            Close Full-Screen Dossier
          </button>
        </div>
      </div>
    </div>
  );
};
