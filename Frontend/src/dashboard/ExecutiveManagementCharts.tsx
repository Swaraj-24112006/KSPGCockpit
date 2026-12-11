import { Building2, Calendar, Filter, Layers, RefreshCw } from 'lucide-react';
import {
  ExecutiveTypeSplit,
  ExecutiveStatusSummary,
  MonthlyTrendPoint,
  ExecutiveDeptVolume,
  ExecutiveDeptSavings,
} from '../types';
import { formatIndianRupees } from '../utils';
import { Point2D } from '../components/charts/chartPrimitives';
import { AnalyticsSkeleton, LastUpdatedBadge } from '../components/charts/AnalyticsStates';

interface ExecutiveManagementChartsProps {
  isLoading: boolean;
  hasData: boolean;
  isFetching: boolean;
  generatedAt?: string;
  onRefetch: () => void;
  total: number;
  selectedYear: number | string;
  setSelectedYear: (v: number | string) => void;
  selectedMonth: string;
  setSelectedMonth: (v: string) => void;
  selectedType: 'ALL' | 'Idea' | 'Kaizen';
  setSelectedType: (v: 'ALL' | 'Idea' | 'Kaizen') => void;
  selectedStatus: 'ALL' | 'Closed' | 'Open' | 'Reject';
  setSelectedStatus: (v: 'ALL' | 'Closed' | 'Open' | 'Reject') => void;
  selectedDept: string;
  setSelectedDept: (v: string) => void;
  options: { years: number[]; departments: { code: string; name: string; color: string }[] };
  typeSplit: ExecutiveTypeSplit[];
  typeDonutArcs: any[];
  statusMax: number;
  statusBars: (ExecutiveStatusSummary & { height: number; y: number })[];
  monthTrend: MonthlyTrendPoint[];
  monthPoints: Point2D[];
  maxMonthVal: number;
  monthLinePath: string;
  deptVolume: ExecutiveDeptVolume[];
  deptVolumeArcs: any[];
  deptSavings: ExecutiveDeptSavings[];
  deptSavingsArcs: any[];
}

export function ExecutiveManagementCharts(props: ExecutiveManagementChartsProps) {
  const {
    isLoading, hasData, isFetching, generatedAt, onRefetch, total,
    selectedYear, setSelectedYear,
    selectedMonth, setSelectedMonth,
    selectedType, setSelectedType,
    selectedStatus, setSelectedStatus,
    selectedDept, setSelectedDept,
    options, typeSplit, typeDonutArcs,
    statusMax, statusBars, monthTrend, monthPoints, maxMonthVal, monthLinePath,
    deptVolume, deptVolumeArcs, deptSavings, deptSavingsArcs,
  } = props;
  const data = hasData ? { generatedAt } : undefined;
  const refetch = onRefetch;
  return (
      <div className="bg-[#031d38] border border-slate-700/80 rounded-3xl p-6 md:p-8 shadow-2xl text-white space-y-6">

        {/* HEADER BAR & SLICERS / FILTERS */}
        <div className="space-y-4 border-b border-slate-700/60 pb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono font-black uppercase text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/30">
                EXECUTIVE ANALYTICS BOARD
              </span>
              <h2 className="text-xl font-black font-display text-white">IDEA / KAIZEN MANAGEMENT - DASHBOARD</h2>
            </div>
            <div className="flex items-center space-x-2">
              <LastUpdatedBadge generatedAt={data?.generatedAt} isFetching={isFetching} darkMode={true} />
              <button
                type="button"
                onClick={() => refetch()}
                className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* SLICER CONTROLS BAR */}
          <div className="bg-[#08294d] border border-slate-700/80 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 text-xs font-mono">

            {/* Year Slicer */}
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-bold uppercase flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-sky-400" />
                <span>Year Slicer</span>
              </span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full bg-[#031a33] text-white border border-slate-600 rounded-lg p-2 font-bold focus:outline-none cursor-pointer"
              >
                {options.years.map(yr => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>

            {/* Timeline Slicer */}
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-bold uppercase flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-sky-400" />
                <span>Month Timeline</span>
              </span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full bg-[#031a33] text-white border border-slate-600 rounded-lg p-2 font-bold focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Months ({selectedYear})</option>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, idx) => (
                  <option key={m} value={idx + 1}>{m}</option>
                ))}
              </select>
            </div>

            {/* Type Slicer */}
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-bold uppercase flex items-center space-x-1">
                <Layers className="w-3 h-3 text-amber-400" />
                <span>Type Slicer</span>
              </span>
              <div className="flex rounded-lg overflow-hidden border border-slate-600 bg-[#031a33]">
                {['ALL', 'Idea', 'Kaizen'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t as any)}
                    className={`flex-1 py-1.5 text-xs font-bold transition cursor-pointer ${selectedType === t ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Slicer */}
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-bold uppercase flex items-center space-x-1">
                <Filter className="w-3 h-3 text-emerald-400" />
                <span>Status Slicer</span>
              </span>
              <div className="flex rounded-lg overflow-hidden border border-slate-600 bg-[#031a33]">
                {['ALL', 'Closed', 'Open', 'Reject'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedStatus(s as any)}
                    className={`flex-1 py-1.5 text-xs font-bold transition cursor-pointer ${selectedStatus === s ? 'bg-emerald-500 text-slate-950 font-black' : 'text-slate-300 hover:bg-slate-800'
                      }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Minifactory Slicer */}
            <div className="space-y-1">
              <span className="text-xs text-slate-400 font-bold uppercase flex items-center space-x-1">
                <Building2 className="w-3 h-3 text-indigo-400" />
                <span>Minifactory / Dept</span>
              </span>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full bg-[#031a33] text-white border border-slate-600 rounded-lg p-2 font-bold focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Departments</option>
                {options.departments.map(d => (
                  <option key={d.code} value={d.code}>{d.name}</option>
                ))}
              </select>
            </div>

          </div>
        </div>

        {/* ROW 1 CHARTS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Chart 1: TYPE - IDEA OR KAIZEN */}
          <div className="lg:col-span-4 bg-[#08294d] border border-slate-700 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-extrabold text-white uppercase font-mono border-b border-slate-700 pb-2">
              TYPE - IDEA OR KAIZEN
            </h3>

            {/* Dynamic Donut */}
            <div className="flex flex-col items-center justify-center space-y-4 pt-2">
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {/* Kaizen Arc (Sky) */}
                  {typeDonutArcs[0] && (
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="20"
                      strokeDasharray={`${typeDonutArcs[0].len} ${typeDonutArcs[0].gap}`}
                      strokeDashoffset={typeDonutArcs[0].offset}
                    />
                  )}
                  {/* Idea Arc (Orange) */}
                  {typeDonutArcs[1] && (
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#f97316"
                      strokeWidth="20"
                      strokeDasharray={`${typeDonutArcs[1].len} ${typeDonutArcs[1].gap}`}
                      strokeDashoffset={typeDonutArcs[1].offset}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-black font-mono text-white">{total} Total</span>
                  <span className="text-xs text-slate-300 font-mono">100% Submissions</span>
                </div>
              </div>

              <div className="flex items-center space-x-6 text-xs font-mono">
                {typeSplit.map((t, idx) => (
                  <div key={t.key} className="flex items-center space-x-2">
                    <div className={`w-3.5 h-3.5 rounded-sm ${idx === 0 ? 'bg-sky-400' : 'bg-orange-500'}`} />
                    <span className="font-bold text-slate-200">
                      {t.key}: {t.count} ({t.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Chart 2: STATUS SUMMARY */}
          <div className="lg:col-span-3 bg-[#08294d] border border-slate-700 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-extrabold text-white uppercase font-mono border-b border-slate-700 pb-2">
              STATUS SUMMARY
            </h3>

            <div className="relative w-full h-48 flex items-end justify-around pt-4">
              <svg viewBox="0 0 200 160" className="w-full h-full">
                {statusBars.map((b, idx) => {
                  const x = 20 + idx * 62;
                  const color = b.key === 'Closed' ? '#f97316' : b.key === 'Open' ? '#38bdf8' : '#64748b';
                  return (
                    <g key={b.key}>
                      <rect x={x} y={b.y} width="36" height={b.height} fill={color} rx="3" />
                      <text x={x + 18} y={Math.max(b.y - 5, 12)} fill="#ffffff" fontSize="11" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                        {b.count}
                      </text>
                      <text x={x + 18} y="148" fill="#e2e8f0" fontSize="9" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
                        {b.key.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Chart 3: Month on Month Trend */}
          <div className="lg:col-span-5 bg-[#08294d] border border-slate-700 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-extrabold text-white uppercase font-mono border-b border-slate-700 pb-2">
              Month on Month Submission Volume ({selectedYear})
            </h3>

            <div className="relative w-full h-48">
              <svg viewBox="0 0 450 160" className="w-full h-full">
                {/* Dynamic Trend Line */}
                {monthPoints.length > 1 && (
                  <path
                    d={monthLinePath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                  />
                )}

                {/* Dots with numeric badges */}
                {monthTrend.map((d, i) => {
                  const pt = monthPoints[i];
                  if (!pt) return null;

                  return (
                    <g key={d.month}>
                      <circle cx={pt.x} cy={pt.y} r="4" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
                      {d.count > 0 && (
                        <text x={pt.x} y={pt.y - 7} fill="#ffffff" fontSize="9" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
                          {d.count}
                        </text>
                      )}
                      <text x={pt.x} y="150" fill="#94a3b8" fontSize="8" fontWeight="bold" fontFamily="sans-serif" textAnchor="middle">
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

        </div>

        {/* ROW 2 CHARTS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">

          {/* Donut 1: Minifactory/Dept-wise Kaizen Count */}
          <div className="bg-[#08294d] border border-slate-700 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-extrabold text-white uppercase font-mono border-b border-slate-700 pb-2">
              Minifactory / Dept-wise Volume Breakdown
            </h3>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="w-40 h-40 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {deptVolume.map((d, idx) => {
                    const arc = deptVolumeArcs[idx];
                    if (!arc || arc.len === 0) return null;
                    return (
                      <circle
                        key={d.code}
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke={d.color}
                        strokeWidth="18"
                        strokeDasharray={`${arc.len} ${arc.gap}`}
                        strokeDashoffset={arc.offset}
                      />
                    );
                  })}
                  <text x="50" y="52" fill="#ffffff" fontSize="11" fontWeight="900" fontFamily="monospace" textAnchor="middle" className="rotate-90 origin-center">
                    Units
                  </text>
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono flex-1">
                {deptVolume.map(d => (
                  <div key={d.code} className="flex items-center space-x-1.5">
                    <div className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-slate-200 font-bold truncate">
                      {d.name}: {d.count} ({Math.round(d.pct)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Donut 2: Cost Saving/Avoidance in INR */}
          <div className="bg-[#08294d] border border-slate-700 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-extrabold text-white uppercase font-mono border-b border-slate-700 pb-2">
              Cost Saving / Avoidance Share in INR
            </h3>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="w-40 h-40 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {deptSavings.map((d, idx) => {
                    const arc = deptSavingsArcs[idx];
                    if (!arc || arc.len === 0) return null;
                    return (
                      <circle
                        key={d.code}
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke={d.color}
                        strokeWidth="18"
                        strokeDasharray={`${arc.len} ${arc.gap}`}
                        strokeDashoffset={arc.offset}
                      />
                    );
                  })}
                  <text x="50" y="52" fill="#ffffff" fontSize="11" fontWeight="900" fontFamily="monospace" textAnchor="middle" className="rotate-90 origin-center">
                    ₹ Share
                  </text>
                </svg>
              </div>

              <div className="space-y-1.5 text-xs font-mono flex-1">
                {deptSavings.slice(0, 4).map(d => (
                  <div key={d.code} className="flex items-center justify-between text-slate-200 font-bold border-b border-slate-700/60 pb-1">
                    <span className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 rounded-xs inline-block shrink-0" style={{ backgroundColor: d.color }} />
                      <span>{d.name}</span>
                    </span>
                    <span className="font-black text-lime-400">
                      ₹{Math.round(d.savings).toLocaleString('en-IN')} ({Math.round(d.pct)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

      </div>
  );
}
