import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { ArrowUpRight, Truck } from 'lucide-react';
import { computeRmTrendMetrics } from './performanceMetrics';

interface PerformanceRmTrendsSectionProps {
  rmTrendMetrics: ReturnType<typeof computeRmTrendMetrics>;
  onNavigateToRMSupply?: () => void;
}

export const PerformanceRmTrendsSection: React.FC<PerformanceRmTrendsSectionProps> = ({
  rmTrendMetrics,
  onNavigateToRMSupply
}) => {
  return (
    <div id="section-rm-trends" className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-600" />
            <span>Raw Material (RM) Availability Trends over Last 4 Weeks</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Weekly component coverage rate % across W1, W2, W3, and W4 against safety buffer and customer BOM demand.
          </p>
        </div>
        {onNavigateToRMSupply && (
          <button
            onClick={onNavigateToRMSupply}
            className="text-xs font-semibold text-amber-600 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
          >
            <span>View Full RM/PM Matrix</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              4-Week Material Availability Rate (%)
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> 95% Target
              </span>
              <span className="flex items-center gap-1 text-amber-600 font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> 85% Warning
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={rmTrendMetrics.weekTrends}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="availGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  domain={[50, 100]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-xl text-xs border border-slate-700">
                          <div className="font-bold text-white mb-1 border-b border-slate-700 pb-1">
                            {data.weekLabel}
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-amber-400">Availability Rate:</span>
                            <span className="font-mono font-bold text-amber-300">{data.availabilityPct}%</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-emerald-400">Full Coverage (Safe):</span>
                            <span className="font-mono font-bold text-emerald-300">{data.okCount} parts</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-yellow-400">Low Buffer:</span>
                            <span className="font-mono font-bold text-yellow-300">{data.warningCount} parts</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-rose-400">Critical Shortages:</span>
                            <span className="font-mono font-bold text-rose-300">{data.shortageCount} parts</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={95} stroke="#10b981" strokeDasharray="3 3" label={{ value: '95% SLA Target', fill: '#10b981', fontSize: 10, position: 'right' }} />
                <ReferenceLine y={85} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: '85% Threshold', fill: '#f43f5e', fontSize: 10, position: 'right' }} />
                <Area
                  type="monotone"
                  dataKey="availabilityPct"
                  name="Availability %"
                  stroke="#d97706"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#availGradient)"
                  dot={{ r: 5, fill: '#d97706' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              Shortage Severity Distribution
            </h4>
            <span className="text-xs text-slate-500">Component Count</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rmTrendMetrics.weekTrends}
                margin={{ top: 10, right: 15, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-xl text-xs border border-slate-700">
                          <div className="font-bold text-white mb-1 border-b border-slate-700 pb-1">
                            {data.weekLabel}
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-emerald-400">OK (Sufficient):</span>
                            <span className="font-mono font-bold">{data.okCount}</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-yellow-400">Warning (Low Buffer):</span>
                            <span className="font-mono font-bold">{data.warningCount}</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-rose-400">Critical Shortage:</span>
                            <span className="font-mono font-bold text-rose-300">{data.shortageCount}</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="okCount" name="Adequate Buffer" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="warningCount" name="Low Buffer (< Safety)" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                <Bar dataKey="shortageCount" name="Critical Shortage (< 0)" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sub-Category Availability Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
        {rmTrendMetrics.subCategoryData.map((sub) => (
          <div
            key={sub.category}
            className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 text-xs flex flex-col justify-between"
          >
            <div>
              <div className="font-bold text-slate-800 line-clamp-1">{sub.category}</div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-base font-extrabold font-mono text-slate-900">
                  {sub.availabilityPct}%
                </span>
                <span className={`text-xs font-bold ${sub.shortage > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {sub.shortage > 0 ? `${sub.shortage} Shortage` : '100% Covered'}
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-1 mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  sub.availabilityPct >= 95 ? 'bg-emerald-500' : sub.availabilityPct >= 75 ? 'bg-amber-500' : 'bg-rose-500'
                }`}
                style={{ width: `${sub.availabilityPct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
