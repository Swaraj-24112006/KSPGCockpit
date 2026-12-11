import type { Dispatch, SetStateAction } from 'react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell, ReferenceLine, LabelList,
} from 'recharts';
import { FileSpreadsheet, CheckCircle2, IndianRupee, Users, Clock, Award } from 'lucide-react';
import { formatIndianRupeesCompact } from '../../../utils';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';

interface DashboardKpiAndYoyRowProps {
  darkTheme: boolean;
  totalCount: number;
  implementedCount: number;
  implRatePct: number;
  totalSavings: number;
  avgSavingsPerSheet: number;
  live2026Stats: any;
  pendingCount: number;
  fiveMCompliancePct: number;
  fiveMClosedCount: number;
  combinedYearlySeries: any[];
  selectedYear: string;
  setSelectedYear: Dispatch<SetStateAction<string>>;
  setShowTemplateModal: (v: boolean) => void;
}

export function DashboardKpiAndYoyRow(props: DashboardKpiAndYoyRowProps) {
  const {
    darkTheme, totalCount, implementedCount, implRatePct, totalSavings,
    avgSavingsPerSheet, live2026Stats, pendingCount, fiveMCompliancePct,
    fiveMClosedCount, combinedYearlySeries, selectedYear, setSelectedYear,
    setShowTemplateModal,
  } = props;

  return (
    <>
        {/* ====================================================================
            3. 6 EXECUTIVE KPI SCORECARDS
           ==================================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* KPI 1 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#051C2C] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#005EB8]">Live 2026 Kaizens</span>
              <FileSpreadsheet className="w-4 h-4 text-[#051C2C]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono tabular-nums">{totalCount}</span>
              <span className="text-xs font-mono font-bold text-[#0D9488] bg-[#F0FDFA] border border-[#99F6E4] px-1.5 py-0.5 rounded-xs">
                Live 2026
              </span>
            </div>
          </div>

          {/* KPI 2 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#005EB8] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#005EB8]">Implemented</span>
              <CheckCircle2 className="w-4 h-4 text-[#005EB8]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#005EB8] tabular-nums">{implementedCount}</span>
              <span className="text-xs font-mono font-bold text-[#051C2C]">{implRatePct}% Rate</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#005EB8] rounded-full" style={{ width: `${implRatePct}%` }} />
            </div>
          </div>

          {/* KPI 3 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0D9488] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#0D9488]">Verified Savings</span>
              <IndianRupee className="w-4 h-4 text-[#0D9488]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-xl font-black font-mono text-[#0D9488] tabular-nums">
                {formatIndianRupeesCompact(totalSavings)}
              </span>
              <span className="text-xs font-mono font-bold text-[#475569]">Annualized</span>
            </div>
            <div className="mt-2 text-xs font-mono text-[#475569] flex justify-between">
              <span>Avg / Sheet:</span>
              <span className="font-bold text-[#051C2C]">{formatIndianRupeesCompact(avgSavingsPerSheet)}</span>
            </div>
          </div>

          {/* KPI 4 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#0284C7] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#0284C7]">Kaizen / Employee</span>
              <Users className="w-4 h-4 text-[#0284C7]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#051C2C] dark:text-white tabular-nums">
                {live2026Stats.perEmployee}
              </span>
              <span className="text-xs font-mono font-bold text-[#0D9488]">Target: 1.50</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#0284C7] rounded-full" style={{ width: '92%' }} />
            </div>
          </div>

          {/* KPI 5 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#D97706] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#D97706]">Pending CFT Review</span>
              <Clock className="w-4 h-4 text-[#D97706]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#D97706] tabular-nums">{pendingCount}</span>
              <span className="text-xs font-mono font-bold text-[#475569]">SLA &lt; 7d</span>
            </div>
            <div className="mt-2 text-xs font-mono text-[#475569] flex justify-between">
              <span>Queue Share:</span>
              <span className="font-bold text-[#051C2C]">{100 - implRatePct}%</span>
            </div>
          </div>

          {/* KPI 6 */}
          <div className={`p-3.5 rounded-xl border border-t-[3px] border-t-[#1E40AF] ${
            darkTheme ? 'bg-[#0B192C] border-slate-800' : 'bg-white border-[#CBD5E1] shadow-2xs'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-black uppercase text-[#1E40AF]">5M &amp; PFMEA Audit</span>
              <Award className="w-4 h-4 text-[#1E40AF]" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-black font-mono text-[#1E40AF] tabular-nums">{fiveMCompliancePct}%</span>
              <span className="text-xs font-mono font-bold text-[#475569]">{fiveMClosedCount}/{totalCount}</span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#1E40AF] rounded-full" style={{ width: `${fiveMCompliancePct}%` }} />
            </div>
          </div>
        </div>

        {/* ====================================================================
            4. ROW 1 CHARTS: PRE-2026 STATIC + 2026 LIVE YoY TRENDS
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 6 Cols: YoY Kaizen Implemented & YoY Growth (Pre-2026 Static vs 2026 Live) */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="1. Year-on-Year Kaizens Implemented (Pre-2026 Static Baseline + 2026 Live)"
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
            insightText="2021–2025 bars reflect uploaded Historical Template; 2026 YTD updates live as sheets are logged."
            insightHighlight={`${combinedYearlySeries[combinedYearlySeries.length - 1]?.implemented || 0} in 2026`}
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
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: darkTheme ? '#94a3b8' : '#475569'
                      }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tickFormatter={(v) => `₹${v}L`}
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
                                {d.isLive ? 'LIVE 2026+' : 'STATIC PRE-2026'}
                              </span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">Implemented Kaizens:</span>
                              <span className="font-black text-white">{d.implemented}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">YoY Change:</span>
                              <span className="font-bold text-emerald-400">{d.yoyGrowth}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-amber-300">Cost Saved:</span>
                              <span className="font-bold text-amber-300">₹{d.costSavedLakh} Lakh</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="implemented"
                      name="Implemented Kaizens"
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
                        dataKey="implemented"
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
                      name="Savings (₹ Lakh)"
                      stroke="#D97706"
                      strokeWidth={isExpanded ? 3.5 : 2.5}
                      dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 6 Cols: YoY Kaizen Per Employee Density */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="2. Year-on-Year Kaizen Density per Employee (2021–2025 Static + 2026 Live)"
            badge="DENSITY PER EMPLOYEE"
            accentColor="sky"
            insightText="Plant crossed the 1.50 Kaizens/Employee world-class threshold in 2025 and maintains strong momentum in 2026."
            insightHighlight="Target ≥ 1.50 / Emp"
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
                      domain={[0, 2.2]}
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: darkTheme ? '#94a3b8' : '#475569'
                      }}
                    />
                    <Tooltip
                      formatter={(val: any, name: any) => [val, name]}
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
                      y={1.5}
                      stroke="#D97706"
                      strokeDasharray="5 5"
                      strokeWidth={isExpanded ? 3 : 2}
                      label={{
                        value: 'Target: 1.50 / Emp',
                        position: 'insideTopLeft',
                        fill: '#D97706',
                        fontSize: isExpanded ? 13 : 10,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                    <Bar
                      dataKey="perEmployee"
                      name="Kaizens / Employee"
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
                        dataKey="perEmployee"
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
    </>
  );
}
