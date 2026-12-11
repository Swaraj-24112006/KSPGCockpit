import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ArrowUpRight, Factory } from 'lucide-react';
import { computeFulfillmentMetrics } from './performanceMetrics';

interface PerformanceFulfillmentSectionProps {
  fulfillmentMetrics: ReturnType<typeof computeFulfillmentMetrics>;
  onNavigateToCockpit?: () => void;
}

export const PerformanceFulfillmentSection: React.FC<PerformanceFulfillmentSectionProps> = ({
  fulfillmentMetrics,
  onNavigateToCockpit
}) => {
  return (
    <div id="section-monthly-fulfillment" className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Factory className="w-4 h-4 text-blue-600" />
            <span>Monthly Finished Goods Fulfillment Rates</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Planned volume targets vs. SAP MB51 Movement 101 actual receipts across Finished Goods lines.
          </p>
        </div>
        {onNavigateToCockpit && (
          <button
            onClick={onNavigateToCockpit}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
          >
            <span>Jump to Monday Cockpit</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              FG Plan Target vs Actual Produced (Units)
            </h4>
            <span className="text-xs text-slate-500">Mvt 101 Receipts</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fulfillmentMetrics.fgChartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-xl text-xs border border-slate-700">
                          <div className="font-bold text-slate-100 border-b border-slate-700 pb-1 mb-1.5">
                            {data.fullName}
                          </div>
                          <div className="text-slate-300 text-xs mb-1">
                            Customer: <span className="font-semibold text-white">{data.customer}</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-slate-400">Plan Target:</span>
                            <span className="font-mono font-bold">{data.target.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-blue-400">Actual 101 Prod:</span>
                            <span className="font-mono font-bold text-blue-300">{data.actual.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-emerald-400">Fulfillment:</span>
                            <span className="font-mono font-bold text-emerald-300">{data.fulfillmentRate}%</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs pt-1 border-t border-slate-800">
                            <span className="text-amber-400">Net Gap:</span>
                            <span className={`font-mono font-bold ${data.gap < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                              {data.gap.toLocaleString()} units
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={32}
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Bar dataKey="target" name="Monthly Plan Target" fill="#94a3b8" radius={[4, 4, 0, 0]} barSize={26} />
                <Bar dataKey="actual" name="Actual Production (101)" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50/70 rounded-lg p-3 border border-slate-200/70">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              Weekly Run-Rate Progression
            </h4>
            <span className="text-xs text-slate-500">W1 - W4 Actual vs Plan</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={fulfillmentMetrics.weeklyProgressionData}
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
                  tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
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
                            <span className="text-slate-400">Planned:</span>
                            <span className="font-mono font-bold">{data.planned.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-blue-400">Actual (101):</span>
                            <span className="font-mono font-bold text-blue-300">{data.actual.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs">
                            <span className="text-emerald-400">Dispatches (601):</span>
                            <span className="font-mono font-bold text-emerald-300">{data.dispatch.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 text-xs pt-1 border-t border-slate-800">
                            <span className="text-amber-400">Weekly Achievement:</span>
                            <span className="font-mono font-bold text-amber-300">{data.rate}%</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="planned"
                  name="Weekly Plan"
                  stroke="#64748b"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Weekly Actual (101)"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#2563eb' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Line Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
        {fulfillmentMetrics.fgChartData.map((fg) => {
          const isAhead = fg.gap >= 0;
          return (
            <div
              key={fg.fgCode}
              className="bg-white rounded-lg p-3 border border-slate-200 shadow-2xs hover:border-slate-300 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-slate-400">{fg.fgCode}</span>
                  <h5 className="font-bold text-xs text-slate-900 leading-tight line-clamp-1">
                    {fg.fullName}
                  </h5>
                  <span className="text-xs text-slate-500">{fg.customer}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold font-mono shrink-0 ${
                    fg.fulfillmentRate >= 80
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : fg.fulfillmentRate >= 20
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {fg.fulfillmentRate}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs mt-3 pt-2.5 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-400">Target</div>
                  <div className="font-bold font-mono text-slate-700 mt-0.5">{fg.target.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Actual (101)</div>
                  <div className="font-bold font-mono text-blue-600 mt-0.5">{fg.actual.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Gap / Shortfall</div>
                  <div className={`font-bold font-mono mt-0.5 ${isAhead ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {fg.gap > 0 ? `+${fg.gap}` : fg.gap}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
