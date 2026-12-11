import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  LabelList
} from 'recharts';
import { PowerBiVisualCard } from '../../../../dashboard/common/SfcPowerBiShared';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardYoYChartsProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardYoYCharts: React.FC<PpsrDashboardYoYChartsProps> = ({ data, analytics }) => {
  const {
    darkTheme,
    selectedYear,
    setSelectedYear,
    setShowTemplateModal
  } = data;

  const {
    live2026Stats,
    combinedYearlySeries
  } = analytics;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left 6 Cols: YoY 8D Projects Closed & Annualized Savings (Pre-2026 Static vs 2026 Live) */}
      <PowerBiVisualCard
        className="lg:col-span-6"
        darkTheme={darkTheme}
        title="1. Year-on-Year 8D PPSRs Closed (Pre-2026 Static Baseline + Live DB)"
        badge="HISTORICAL + LIVE YoY"
        accentColor="indigo"
        headerRight={
          <button
            type="button"
            onClick={() => setShowTemplateModal(true)}
            className="px-2 py-1 rounded text-xs font-mono font-bold bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE] hover:bg-blue-100 cursor-pointer"
          >
            Edit Pre-2026 Data
          </button>
        }
        insightText={`2021â€“2025 bars reflect Historical Baseline; 2026+ updates live (${live2026Stats.closedCount} Closed of ${live2026Stats.totalLogged} Logged).`}
        insightHighlight={`${live2026Stats.closedCount} Closed in 2026`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={combinedYearlySeries}
                margin={{
                  top: isExpanded ? 32 : 22,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -10,
                  bottom: isExpanded ? 20 : 5
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                <XAxis
                  dataKey="rawYear"
                  tick={{
                    fontSize: isExpanded ? 14 : 10,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fill: darkTheme ? '#cbd5e1' : '#051C2C'
                  }}
                />
                <YAxis
                  yAxisId="left"
                  allowDecimals={false}
                  tick={{
                    fontSize: isExpanded ? 13 : 10,
                    fontFamily: 'monospace',
                    fill: darkTheme ? '#94a3b8' : '#475569'
                  }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `â‚¹${v}L`}
                  tick={{
                    fontSize: isExpanded ? 13 : 10,
                    fontFamily: 'monospace',
                    fill: '#D97706'
                  }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                        <div className="font-black text-sky-300 border-b border-slate-700 pb-1 flex items-center justify-between gap-3">
                          <span>Year {d.year}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${d.isLive ? 'bg-teal-500 text-slate-950' : 'bg-slate-700 text-slate-200'}`}>
                            {d.isLive ? 'LIVE DB' : 'STATIC PRE-2026'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-300">Closed 8D Reports:</span>
                          <span className="font-black text-white">{d.closedCount}</span>
                        </div>
                        {d.isLive && (
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-300">Total 8Ds Logged:</span>
                            <span className="font-bold text-sky-300">{d.totalLogged}</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-300">YoY Change:</span>
                          <span className="font-bold text-emerald-400">{d.yoyGrowth}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-amber-300">Annualized Saved:</span>
                          <span className="font-bold text-amber-300">â‚¹{d.costSavedLakh} Lakh</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="closedCount"
                  name="Closed 8D Reports"
                  maxBarSize={isExpanded ? 110 : 54}
                  radius={[5, 5, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                >
                  {combinedYearlySeries.map((entry) => (
                    <Cell
                      key={entry.rawYear}
                      fill={
                        selectedYear !== 'ALL' && selectedYear !== entry.rawYear
                          ? '#CBD5E1'
                          : entry.isLive
                          ? '#0D9488'
                          : '#051C2C'
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="closedCount"
                    position="top"
                    style={{
                      fill: darkTheme ? '#ffffff' : '#051C2C',
                      fontSize: isExpanded ? 15 : 11,
                      fontWeight: 900,
                      fontFamily: 'monospace'
                    }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="costSavedLakh"
                  name="Annual Savings (â‚¹ Lakh)"
                  stroke="#D97706"
                  strokeWidth={isExpanded ? 3.5 : 2.5}
                  dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PowerBiVisualCard>

      {/* Right 6 Cols: YoY Post-8D Residual Defect % Benchmark */}
      <PowerBiVisualCard
        className="lg:col-span-6"
        darkTheme={darkTheme}
        title="2. Year-on-Year Post-8D Residual Defect Rejection % Benchmark"
        badge="DEFECT ELIMINATION"
        accentColor="sky"
        insightText={
          live2026Stats.avgResidualDefectPct !== null
            ? `2026 live audited residual defect average is ${live2026Stats.avgResidualDefectPct}% across ${live2026Stats.auditedDefectCount} audited 8D(s) vs 0.50% target.`
            : 'Awaiting post-countermeasure defect % audits in 2026 PPSR reports.'
        }
        insightHighlight="Target â‰¤ 0.50% Rej"
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={combinedYearlySeries}
                margin={{
                  top: isExpanded ? 32 : 22,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -10,
                  bottom: isExpanded ? 20 : 5
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                <XAxis
                  dataKey="rawYear"
                  tick={{
                    fontSize: isExpanded ? 14 : 10,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fill: darkTheme ? '#cbd5e1' : '#051C2C'
                  }}
                />
                <YAxis
                  domain={[0, 'auto']}
                  tickFormatter={(v) => `${v}%`}
                  tick={{
                    fontSize: isExpanded ? 13 : 10,
                    fontFamily: 'monospace',
                    fill: darkTheme ? '#94a3b8' : '#475569'
                  }}
                />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    val !== null && val !== undefined ? `${val}%` : 'Pending Audit',
                    name
                  ]}
                  contentStyle={{
                    backgroundColor: '#051C2C',
                    color: '#fff',
                    borderRadius: '10px',
                    border: '1px solid #334155',
                    fontSize: isExpanded ? '13px' : '11px',
                    fontFamily: 'monospace'
                  }}
                />
                <ReferenceLine
                  y={0.5}
                  stroke="#D97706"
                  strokeDasharray="5 5"
                  strokeWidth={isExpanded ? 3 : 2}
                  label={{
                    value: 'Target: â‰¤ 0.50% Defect Rate',
                    position: 'insideTopRight',
                    fill: '#D97706',
                    fontSize: isExpanded ? 13 : 10,
                    fontWeight: 900,
                    fontFamily: 'monospace'
                  }}
                />
                <Bar
                  dataKey="avgResidualDefectPct"
                  name="Residual Rejection %"
                  maxBarSize={isExpanded ? 110 : 54}
                  radius={[5, 5, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                >
                  {combinedYearlySeries.map((entry) => (
                    <Cell
                      key={entry.rawYear}
                      fill={entry.isLive ? '#0D9488' : '#005EB8'}
                    />
                  ))}
                  <LabelList
                    dataKey="avgResidualDefectPct"
                    formatter={(v: any) => (v !== null && v !== undefined ? `${v}%` : '')}
                    position="top"
                    style={{
                      fill: darkTheme ? '#ffffff' : '#051C2C',
                      fontSize: isExpanded ? 15 : 11,
                      fontWeight: 900,
                      fontFamily: 'monospace'
                    }}
                  />
                </Bar>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PowerBiVisualCard>
    </div>
  );
};
