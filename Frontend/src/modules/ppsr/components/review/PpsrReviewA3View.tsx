import React from 'react';
import { PpsrReport } from '../../../../types';
import { ChevronDown, Eye, Layers, Printer, Users } from 'lucide-react';
import { PpsrReviewA3Sheet } from './PpsrReviewA3Sheet';

interface PpsrReviewA3ViewProps {
  reportsCount: number;
  selectedReport: PpsrReport;
  selectedId: string;
  setSelectedId: (id: string) => void;
  pendingList: PpsrReport[];
  closedList: PpsrReport[];
  isPendingCollapsed: boolean;
  setIsPendingCollapsed: (v: boolean) => void;
  isReviewedCollapsed: boolean;
  setIsReviewedCollapsed: (v: boolean) => void;
  setPresentingReport: (r: PpsrReport) => void;
  openReviewModal: (r: PpsrReport) => void;
  onInspectReport?: (r: PpsrReport) => void;
}

export function PpsrReviewA3View({
  reportsCount,
  selectedReport,
  selectedId,
  setSelectedId,
  pendingList,
  closedList,
  isPendingCollapsed,
  setIsPendingCollapsed,
  isReviewedCollapsed,
  setIsReviewedCollapsed,
  setPresentingReport,
  openReviewModal,
  onInspectReport,
}: PpsrReviewA3ViewProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-in">
      {/* Left Sidebar Queue */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-black uppercase font-mono text-slate-800 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-600" />
              <span>PPSR Queue</span>
            </span>
            <span className="text-xs font-mono text-slate-400 font-bold">
              {reportsCount} Total
            </span>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setIsPendingCollapsed(!isPendingCollapsed)}
              className="w-full flex items-center justify-between text-xs font-black uppercase font-mono text-amber-700 bg-amber-50 p-2 rounded-xl border border-amber-100"
            >
              <span>Pending Committee Review ({pendingList.length})</span>
              <ChevronDown className={`w-3.5 h-3.5 transition ${isPendingCollapsed ? '-rotate-90' : ''}`} />
            </button>

            {!isPendingCollapsed && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {pendingList.map(r => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                      selectedId === r.id
                        ? 'bg-violet-50/80 border-violet-300 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-xs text-slate-900">{r.ppsrNo}</span>
                      <span className="text-xs font-bold uppercase font-mono px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1 line-clamp-1">{r.title}</p>
                    <span className="text-xs text-slate-400 font-mono block mt-0.5">
                      ðŸ­ {r.plant || 'Pune'} â€¢ Line: {r.lineStation || 'ST-3'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsReviewedCollapsed(!isReviewedCollapsed)}
              className="w-full flex items-center justify-between text-xs font-black uppercase font-mono text-emerald-700 bg-emerald-50 p-2 rounded-xl border border-emerald-100"
            >
              <span>Completed / Approved ({closedList.length})</span>
              <ChevronDown className={`w-3.5 h-3.5 transition ${isReviewedCollapsed ? '-rotate-90' : ''}`} />
            </button>

            {!isReviewedCollapsed && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {closedList.map(r => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                      selectedId === r.id
                        ? 'bg-emerald-50/80 border-emerald-300 shadow-xs'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-xs text-slate-900">{r.ppsrNo}</span>
                      <span className="text-xs font-bold uppercase font-mono px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                        Approved
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 mt-1 line-clamp-1">{r.title}</p>
                    <span className="text-xs text-emerald-600 font-mono font-bold block mt-0.5">
                      â‚¹{(r.costSavePerMonth || 0).toLocaleString('en-IN')}/mo saved
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right A3 Canvas & Decision Panel */}
      <div className="lg:col-span-8 space-y-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-mono uppercase font-black text-slate-400 tracking-wider block">
              Active Ticket Under Review
            </span>
            <h3 className="text-sm font-black font-mono text-slate-900">
              {selectedReport.ppsrNo} â€¢ {selectedReport.title}
            </h3>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setPresentingReport(selectedReport)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase font-mono px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Launch Committee Presentation Mode"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Present Mode</span>
            </button>

            <button
              type="button"
              onClick={() => openReviewModal(selectedReport)}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black uppercase font-mono px-4 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Audit / Set Decision</span>
            </button>

            <button
              type="button"
              onClick={() => onInspectReport && onInspectReport(selectedReport)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase font-mono px-3 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Inspect Print</span>
            </button>
          </div>
        </div>

        <PpsrReviewA3Sheet selectedReport={selectedReport} />
      </div>
    </div>
  );
}
