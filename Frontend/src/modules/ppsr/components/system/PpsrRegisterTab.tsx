import React from 'react';
import { PpsrReport } from '../../../../types';
import { ChevronRight, Compass, Printer, Search, SlidersHorizontal } from 'lucide-react';

interface PpsrRegisterTabProps {
  filteredReports: PpsrReport[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  plantFilter: string;
  setPlantFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  setPresentingReport: (r: PpsrReport) => void;
  onInspectReport?: (r: PpsrReport) => void;
  setSelectedReport: (r: PpsrReport) => void;
}

export function PpsrRegisterTab({
  filteredReports,
  searchQuery,
  setSearchQuery,
  plantFilter,
  setPlantFilter,
  statusFilter,
  setStatusFilter,
  setPresentingReport,
  onInspectReport,
  setSelectedReport,
}: PpsrRegisterTabProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-2xs space-y-6">
      {/* Filtering row */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-150">
        <div className="relative w-full md:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search Title, Report ID or Lead..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 font-medium"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="flex items-center space-x-1 shrink-0 text-slate-400">
            <SlidersHorizontal className="w-4 h-4" />
            <span className="text-xs font-bold uppercase font-mono">Filters:</span>
          </div>

          <select
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
          >
            <option value="all">All Plants</option>
            <option value="Pune">Pune Plant</option>
            <option value="Chennai">Chennai Plant</option>
            <option value="Hosur">Hosur Plant</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In-Progress">In-Progress</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Master spreadsheet table */}
      <div className="overflow-x-auto border border-slate-200 rounded-2xl">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-slate-900 text-slate-200 text-xs uppercase font-mono tracking-wider">
            <tr className="divide-x divide-slate-800 border-b border-slate-800">
              <th className="p-3 text-center w-24">Report ID</th>
              <th className="p-3">Problem Title &amp; Location</th>
              <th className="p-3">Discovered By &amp; On</th>
              <th className="p-3">Primary Root Cause</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center w-36">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredReports.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400 font-mono">No reports matching filters found.</td>
              </tr>
            ) : (
              filteredReports.map((r, i) => (
                <tr key={r.id} className={`hover:bg-slate-50/50 transition divide-x divide-slate-100 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                  <td className="p-3 text-center font-black font-mono text-slate-900">{r.ppsrNo}</td>
                  <td className="p-3 space-y-0.5">
                    <span className="font-bold text-slate-800 text-[13px] block">{r.title}</span>
                    <span className="text-xs text-slate-400 font-mono font-medium block">
                      ðŸ­ {r.plant || 'Pune'} â€¢ Line: {r.lineStation || 'ST-3'}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs text-slate-600">
                    <span className="block font-bold">ðŸ‘¤ {r.discoveredBy || r.leadOwner}</span>
                    <span className="block text-slate-500">Opened: {r.openingDate || (r.createdAt ? r.createdAt.split('T')[0] : r.discoveredOn || 'â€”')}</span>
                    {r.status === 'Closed' && (
                      <span className="block text-emerald-700 font-bold">Closed: {r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || 'â€”'}</span>
                    )}
                  </td>
                  <td className="p-3">
                    <p className="text-xs font-mono text-slate-600 line-clamp-2 max-w-sm whitespace-pre-wrap">{r.rootCauseAnalysis || 'Investigation in progress.'}</p>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase font-mono ${r.status === 'Open' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                      r.status === 'In-Progress' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center space-x-1.5">
                      <button
                        onClick={() => setPresentingReport(r)}
                        className="px-2 py-1 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-lg transition-all text-xs font-bold font-mono flex items-center space-x-1 cursor-pointer"
                        title="Step-by-Step Committee Presentation Mode"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Present</span>
                      </button>
                      <button
                        onClick={() => onInspectReport && onInspectReport(r)}
                        className="p-1.5 bg-violet-50 text-violet-600 rounded-lg hover:bg-violet-100 transition-all cursor-pointer"
                        title="Inspect Sheet & Print"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setSelectedReport(r)}
                        className="p-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all cursor-pointer"
                        title="Open on Solver Board"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
