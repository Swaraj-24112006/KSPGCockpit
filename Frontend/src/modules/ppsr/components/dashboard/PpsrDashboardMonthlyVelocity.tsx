import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  LabelList
} from 'recharts';
import { Calendar } from 'lucide-react';
import { PowerBiVisualCard } from '../../../../dashboard/common/SfcPowerBiShared';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardMonthlyVelocityProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardMonthlyVelocity: React.FC<PpsrDashboardMonthlyVelocityProps> = ({ data, analytics }) => {
  const {
    darkTheme,
    selectedYear,
    setSelectedYear,
    setSelectedVelocityYear
  } = data;

  const {
    monthlyOpenCloseStats,
    isPre2026YearSelected
  } = analytics;

  return (
    <div>
      <PowerBiVisualCard
        darkTheme={darkTheme}
        title={`3. Monthly PPSR Opened vs Closed (${monthlyOpenCloseStats.activeYear})`}
        badge="OPENED VS CLOSED"
        accentColor="emerald"
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold ${
              darkTheme
                ? 'bg-slate-900 border-slate-700 text-slate-200'
                : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#051C2C]'
            }`}>
              <Calendar className="w-3.5 h-3.5 text-[#005EB8]" />
              <span>This Month ({monthlyOpenCloseStats.thisMonthLabel}):</span>
              <span className="px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE] font-black">
                {monthlyOpenCloseStats.thisMonthOpened} Opened
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4] font-black">
                {monthlyOpenCloseStats.thisMonthClosed} Closed
              </span>
            </div>
            {selectedYear === 'ALL' && monthlyOpenCloseStats.availableYears.length > 0 && (
              <select
                aria-label="Select year for Monthly Opened vs Closed chart"
                value={monthlyOpenCloseStats.activeYear}
                onChange={(e) => setSelectedVelocityYear(Number(e.target.value))}
                className={`px-2 py-1 rounded text-xs font-mono font-bold border outline-none cursor-pointer ${
                  darkTheme
                    ? 'bg-slate-900 border-slate-700 text-white'
                    : 'bg-white border-[#CBD5E1] text-[#051C2C]'
                }`}
              >
                {monthlyOpenCloseStats.availableYears.map(yr => (
                  <option key={yr} value={yr}>
                    {yr} Monthly
                  </option>
                ))}
              </select>
            )}
          </div>
        }
        insightText={`This Month (${monthlyOpenCloseStats.thisMonthLabel}): ${monthlyOpenCloseStats.thisMonthOpened} PPSR(s) opened & ${monthlyOpenCloseStats.thisMonthClosed} closed by Steering Committee. Full-year ${monthlyOpenCloseStats.activeYear}: ${monthlyOpenCloseStats.yearTotalOpened} Opened Â· ${monthlyOpenCloseStats.yearTotalClosed} Closed.`}
        insightHighlight={`This Month: ${monthlyOpenCloseStats.thisMonthOpened} Open Â· ${monthlyOpenCloseStats.thisMonthClosed} Closed`}
      >
        {(isExpanded) => isPre2026YearSelected ? (
          <div className={`${isExpanded ? 'h-96' : 'h-60'} flex flex-col items-center justify-center text-center p-4`}>
            <p className="text-xs font-mono text-[#475569] max-w-md">
              Pre-2026 baseline ({selectedYear}) holds yearly summary totals only. Monthly submission opening &amp; committee closing date logs begin with Live 2026+ PPSR records.
            </p>
            <button
              type="button"
              onClick={() => setSelectedYear('ALL')}
              className="mt-3 px-3 py-1.5 rounded-lg bg-[#051C2C] text-white text-xs font-mono font-bold cursor-pointer hover:bg-[#005EB8]"
            >
              View Live {monthlyOpenCloseStats.thisMonthLabel} Monthly Chart
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Inline Legend + Quick Counts */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-[#005EB8] inline-block" />
                  <span>PPSR Opened (Final Submit Date): {monthlyOpenCloseStats.yearTotalOpened}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-[#0D9488] inline-block" />
                  <span>PPSR Closed (Committee Approval Date): {monthlyOpenCloseStats.yearTotalClosed}</span>
                </span>
              </div>
              {monthlyOpenCloseStats.currentMonthAxisLabel && (
                <span className="text-xs font-mono font-black uppercase px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                  â˜… Current Month Spotlight: {monthlyOpenCloseStats.thisMonthLabel}
                </span>
              )}
            </div>

            <div className={isExpanded ? 'flex-1 min-h-[500px] h-full w-full' : 'h-64 w-full'}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={monthlyOpenCloseStats.monthlySeries}
                  margin={{
                    top: isExpanded ? 30 : 22,
                    right: isExpanded ? 24 : 16,
                    left: isExpanded ? 4 : -10,
                    bottom: isExpanded ? 20 : 5
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                  <XAxis
                    dataKey="monthAxisLabel"
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fill: darkTheme ? '#cbd5e1' : '#051C2C'
                    }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fill: darkTheme ? '#94a3b8' : '#475569'
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1.5">
                          <div className="font-black text-sky-300 border-b border-slate-700 pb-1 flex items-center justify-between gap-3">
                            <span>{d.monthFull}</span>
                            {d.isCurrentMonth && (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                                THIS MONTH
                              </span>
                            )}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-sky-200">PPSRs Opened:</span>
                            <span className="font-black text-white">{d.openedCount}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-teal-300">PPSRs Closed:</span>
                            <span className="font-black text-teal-300">{d.closedCount}</span>
                          </div>
                          <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                            <span className="text-slate-400">Net Open Change:</span>
                            <span className={`font-black ${d.netFlow > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                              {d.netFlow > 0 ? `+${d.netFlow}` : d.netFlow}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  {monthlyOpenCloseStats.currentMonthAxisLabel && (
                    <ReferenceLine
                      x={monthlyOpenCloseStats.currentMonthAxisLabel}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      strokeWidth={2}
                    />
                  )}
                  <Bar
                    dataKey="openedCount"
                    name="PPSRs Opened"
                    maxBarSize={isExpanded ? 42 : 24}
                    radius={[4, 4, 0, 0]}
                  >
                    {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                      <Cell
                        key={`open-${entry.monthShort}`}
                        fill={entry.isCurrentMonth ? '#0284C7' : '#005EB8'}
                      />
                    ))}
                    <LabelList
                      dataKey="openedCount"
                      formatter={(v: any) => (Number(v) > 0 ? v : '')}
                      position="top"
                      style={{
                        fill: '#005EB8',
                        fontSize: isExpanded ? 13 : 10,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                  </Bar>
                  <Bar
                    dataKey="closedCount"
                    name="PPSRs Closed"
                    maxBarSize={isExpanded ? 42 : 24}
                    radius={[4, 4, 0, 0]}
                  >
                    {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                      <Cell
                        key={`close-${entry.monthShort}`}
                        fill={entry.isCurrentMonth ? '#14B8A6' : '#0D9488'}
                      />
                    ))}
                    <LabelList
                      dataKey="closedCount"
                      formatter={(v: any) => (Number(v) > 0 ? v : '')}
                      position="top"
                      style={{
                        fill: '#0D9488',
                        fontSize: isExpanded ? 13 : 10,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                  </Bar>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </PowerBiVisualCard>
    </div>
  );
};
