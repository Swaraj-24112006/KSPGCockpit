import React from 'react';
import { PpsrReport } from '../../../../types';
import { Compass, Eye, Users } from 'lucide-react';

interface PpsrReviewTableProps {
  reportsCount: number;
  filteredReports: PpsrReport[];
  openReviewModal: (r: PpsrReport) => void;
  setPresentingReport: (r: PpsrReport) => void;
  onSelectA3: (id: string) => void;
}

export function PpsrReviewTable({
  reportsCount,
  filteredReports,
  openReviewModal,
  setPresentingReport,
  onSelectA3,
}: PpsrReviewTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-black uppercase tracking-tight font-mono text-slate-800 flex items-center gap-2">
            <span>ðŸ“‹ BE PPSR Master Register &amp; Decision Tracker</span>
          </h3>
        </div>
        <span className="text-xs font-bold font-mono text-slate-500">
          Showing {filteredReports.length} of {reportsCount} records
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left border-collapse table-auto min-w-[1900px]">
          <thead>
            <tr className="bg-slate-900 text-slate-200 uppercase tracking-wider font-mono text-xs font-black border-b border-slate-800">
              <th className="py-3.5 px-3 sticky left-0 bg-slate-900 text-center border-r border-slate-800 z-10 w-32">Actions</th>
              <th className="py-3.5 px-3 border-r border-slate-800 text-center w-16">Sr. No</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800">PPSR NO</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800">JIRA Ref</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-center">Opening Date</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-center">Closing Date</th>
              <th className="py-3.5 px-3 border-r border-slate-800 text-center">Week</th>
              <th className="py-3.5 px-4 border-r border-slate-800">Problem Title &amp; Location</th>
              <th className="py-3.5 px-4 border-r border-slate-800">Project Leader / CFT</th>
              <th className="py-3.5 px-4 border-r border-slate-800">Primary Root Cause</th>
              <th className="py-3.5 px-3 border-r border-slate-800 text-center">Std Status (MF)</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-center bg-yellow-900 text-yellow-100">PPSR End Date (Yellow Column)</th>
              <th className="py-3.5 px-3 border-r border-slate-800 text-center">% Before</th>
              <th className="py-3.5 px-3 border-r border-slate-800 text-center">% After</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-right bg-emerald-900 text-emerald-100">Cost Save / Mo (â‚¹)</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-right bg-violet-900 text-violet-100">Cost Save / Yr (â‚¹)</th>
              <th className="py-3.5 px-3.5 border-r border-slate-800 text-center">Committee Decision</th>
              <th className="py-3.5 px-4">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-medium text-slate-700 text-xs">
            {filteredReports.length === 0 ? (
              <tr>
                <td colSpan={18} className="p-8 text-center text-slate-400 font-mono">
                  No PPSR tickets matching the selected filters.
                </td>
              </tr>
            ) : (
              filteredReports.map((r, index) => {
                const openingDate = r.openingDate || (r.createdAt ? r.createdAt.split('T')[0] : r.discoveredOn || '-');
                const closingDate = r.status === 'Closed'
                  ? (r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || '-')
                  : 'Pending';
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition border-r border-slate-200">
                    <td className="py-3 px-3 sticky left-0 bg-white border-r border-slate-200 z-10 shadow-[2px_0_5px_rgba(0,0,0,0.05)] text-center">
                      <div className="flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => openReviewModal(r)}
                          className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black uppercase font-mono tracking-wider py-1.5 px-2.5 rounded-lg flex items-center gap-1 transition cursor-pointer shadow-xs"
                          title="Audit & Review Decision"
                        >
                          <Users className="w-3 h-3" />
                          <span>Audit</span>
                        </button>

                        <button
                          onClick={() => setPresentingReport(r)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                          title="Committee Presentation Mode"
                        >
                          <Compass className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => onSelectA3(r.id)}
                          className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition cursor-pointer"
                          title="View A3 Paper Sheet"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 border-r text-center font-mono font-bold text-slate-400 bg-slate-50/40">{index + 1}</td>
                    <td className="py-3 px-3.5 border-r font-mono font-black text-slate-900">{r.ppsrNo}</td>
                    <td className="py-3 px-3.5 border-r font-mono font-bold text-violet-600">{r.jiraNumber || '-'}</td>
                    <td className="py-3 px-3.5 border-r text-center font-mono text-slate-700 whitespace-nowrap">{openingDate}</td>
                    <td className={`py-3 px-3.5 border-r text-center font-mono whitespace-nowrap ${
                      r.status === 'Closed' ? 'text-emerald-700 font-bold bg-emerald-50/40' : 'text-slate-400'
                    }`}>
                      {closingDate}
                    </td>
                    <td className="py-3 px-3 border-r text-center font-mono font-bold text-emerald-600">{r.week || 'WK-28'}</td>

                    <td className="py-3 px-4 border-r">
                      <span className="font-bold text-slate-900 block">{r.title}</span>
                      <span className="text-xs text-slate-400 font-mono block">
                        ðŸ­ {r.plant || 'Pune'} â€¢ Line: {r.lineStation || 'ST-3'}
                      </span>
                    </td>

                    <td className="py-3 px-4 border-r font-mono text-xs">
                      <span className="font-bold text-slate-800 block">ðŸ‘¤ {r.leadOwner || r.projectLeader || 'Lead'}</span>
                      <span className="text-slate-400 block">ðŸ‘¥ CFT: {r.cft || 'Assembly CFT'}</span>
                    </td>

                    <td className="py-3 px-4 border-r text-xs max-w-xs">
                      <p className="line-clamp-2 text-slate-600 font-mono">{r.rootCauseAnalysis || 'Under investigation'}</p>
                    </td>

                    <td className="py-3 px-3 border-r text-center">
                      <span className={`px-2 py-0.5 rounded-md text-xs font-black uppercase font-mono ${
                        r.stdStatusMF === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {r.stdStatusMF || 'Pending'}
                      </span>
                    </td>

                    <td className="py-3 px-3.5 border-r text-center font-mono font-black text-amber-950 bg-yellow-100 border-l border-yellow-400">
                      {r.ppsrEndDate || 'TBD'}
                    </td>

                    <td className="py-3 px-3 border-r text-center font-mono font-bold text-rose-600 bg-rose-50/50">
                      {r.pctBefore || 0}%
                    </td>

                    <td className="py-3 px-3 border-r text-center font-mono font-bold text-emerald-600 bg-emerald-50/50">
                      {r.pctAfter || 0}%
                    </td>

                    <td className="py-3 px-3.5 border-r text-right font-mono font-black text-emerald-700 bg-emerald-50/60">
                      â‚¹{(r.costSavePerMonth || 0).toLocaleString('en-IN')}
                    </td>

                    <td className="py-3 px-3.5 border-r text-right font-mono font-black text-violet-700 bg-violet-50/60">
                      â‚¹{(r.costSavePerAnnum || 0).toLocaleString('en-IN')}
                    </td>

                    <td className="py-3 px-3.5 border-r text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-black uppercase font-mono ${
                        r.committeeDecision === 'Approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        r.committeeDecision === 'Re-work Needed' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {r.committeeDecision || (r.status === 'Closed' ? 'Approved' : 'In Review')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate" title={r.remarks}>
                      {r.remarks || '-'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
