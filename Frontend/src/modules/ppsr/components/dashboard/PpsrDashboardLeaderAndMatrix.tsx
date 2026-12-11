import React from 'react';
import { PpsrReport } from '../../../../types';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList
} from 'recharts';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../../utils';
import { PowerBiVisualCard } from '../../../../dashboard/common/SfcPowerBiShared';
import { cleanLeaderName, getReportSavings } from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardLeaderAndMatrixProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
}

export const PpsrDashboardLeaderAndMatrix: React.FC<PpsrDashboardLeaderAndMatrixProps> = ({
  data,
  analytics,
  onSelectReport,
  onInspectReport
}) => {
  const {
    darkTheme,
    selectedPlant,
    setSelectedPlant,
    selectedLeader,
    setSelectedLeader,
    setInspectLeaderModal,
    setDecompPlant,
    setDecompStation
  } = data;

  const {
    leaderLeaderboard,
    totalSavings,
    plantDonutData,
    plantMatrixRows,
    maxPlantSavings,
    activeDecompPlant,
    decompStations,
    activeDecompStation,
    decompReports
  } = analytics;

  return (
    <>
      {/* ====================================================================
          6. ROW 3: PROJECT LEADER TOPPERS RANKED CHART & MATRIX
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 7 Cols: Leader-wise Stacked Bar + Annualized Cost Savings Line */}
        <PowerBiVisualCard
          className="lg:col-span-7"
          darkTheme={darkTheme}
          title="5. Project Leader 8D Toppers & Annualized Cost Savings Leaderboard"
          badge="PROBLEM-SOLVER TOPPERS"
          accentColor="indigo"
          insightText={
            leaderLeaderboard[0]
              ? `#1 Problem Solver ${leaderLeaderboard[0].name} leads with ${leaderLeaderboard[0].total} 8D(s) (${leaderLeaderboard[0].closed} closed) and ${formatIndianRupeesCompact(leaderLeaderboard[0].savings)} annual savings.`
              : 'No leader activity recorded in active filter.'
          }
          insightHighlight={`${leaderLeaderboard.length} Project Leaders`}
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
              {leaderLeaderboard.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs font-mono text-slate-400">
                  No leader records in active filter scope.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={leaderLeaderboard.slice(0, isExpanded ? 15 : 10)}
                    margin={{
                      top: isExpanded ? 32 : 20,
                      right: isExpanded ? 28 : 16,
                      left: isExpanded ? 4 : -12,
                      bottom: isExpanded ? 45 : 30
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fill: darkTheme ? '#cbd5e1' : '#051C2C'
                      }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={isExpanded ? 68 : 52}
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
                        fill: '#0D9488'
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                            <div className="font-black text-amber-300 border-b border-slate-700 pb-1">
                              Rank #{d.rank} Â· {d.name} ({d.cft})
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">Total 8D Reports:</span>
                              <span className="font-bold">{d.total}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-sky-300">Closed 8Ds:</span>
                              <span className="font-bold">{d.closed}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-emerald-400">Annualized Savings:</span>
                              <span className="font-bold">{formatIndianRupees(d.savings)}</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="closed"
                      stackId="ldr"
                      name="Closed 8D"
                      fill="#051C2C"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[0, 0, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="active"
                      stackId="ldr"
                      name="Active / In-Progress"
                      fill="#0284C7"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                    >
                      <LabelList
                        dataKey="total"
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
                      dataKey="savingsLakh"
                      name="Annual Savings (â‚¹ Lakh)"
                      stroke="#0D9488"
                      strokeWidth={isExpanded ? 3.5 : 2.5}
                      dot={{ r: isExpanded ? 6 : 4, fill: '#0D9488', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </PowerBiVisualCard>

        {/* Right 5 Cols: Problem Solver Toppers Matrix Table with Full-Screen Dossier Trigger */}
        <PowerBiVisualCard
          className="lg:col-span-5"
          darkTheme={darkTheme}
          title="6. Problem-Solver Toppers Ranking Register"
          badge="RANKED REGISTER"
          accentColor="amber"
          insightText="Click 'Dossier' on any project leader row to inspect all their 8D reports in full screen."
          insightHighlight={`${leaderLeaderboard.length} Ranked`}
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
              <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                <thead>
                  <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Rank</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Project Leader</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>CFT / Zone</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>8D Reports</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Annual Saved</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60">
                  {leaderLeaderboard.map((ldr) => {
                    const isSelected = selectedLeader === ldr.name;
                    return (
                      <tr
                        key={ldr.name}
                        className={`transition ${
                          isSelected
                            ? 'bg-[#EFF6FF] dark:bg-sky-950/60 font-black'
                            : darkTheme
                            ? 'hover:bg-slate-800/60'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-black`}>
                          {ldr.rank === 1 ? 'ðŸ¥‡ #1' : ldr.rank === 2 ? 'ðŸ¥ˆ #2' : ldr.rank === 3 ? 'ðŸ¥‰ #3' : `#${ldr.rank}`}
                        </td>
                        <td
                          onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                          className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-bold cursor-pointer hover:underline text-[#051C2C] dark:text-white`}
                        >
                          {ldr.name}
                        </td>
                        <td className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>
                          <span className={`${isExpanded ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-xs'} rounded-xs font-bold bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]`}>
                            {ldr.cft}
                          </span>
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8] tabular-nums`}>
                          {ldr.total} <span className={`${isExpanded ? 'text-xs' : 'text-xs'} text-slate-400`}>({ldr.closed}âœ“)</span>
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#0D9488] tabular-nums`}>
                          {formatIndianRupeesCompact(ldr.savings)}
                        </td>
                        <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>
                          <button
                            type="button"
                            onClick={() => setInspectLeaderModal(ldr.name)}
                            className={`${isExpanded ? 'px-3.5 py-1.5 text-xs' : 'px-2 py-0.5 text-xs'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold cursor-pointer transition`}
                          >
                            Dossier
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {leaderLeaderboard.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No project leaders match active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </PowerBiVisualCard>
      </div>

      {/* ====================================================================
          7. ROW 4: ROOT-CAUSE DECOMPOSITION TREE + PLANT Ã— 6M MATRIX
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left 6 Cols: Interactive Decomposition Tree */}
        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="7. Interactive 8D Value & Root-Cause Decomposition Tree"
          badge="DECOMPOSITION TREE"
          accentColor="indigo"
          insightText={
            activeDecompPlant
              ? `Tracing ${activeDecompPlant} â†’ ${activeDecompStation || 'All Stations'} (${decompReports.length} 8D sheets).`
              : 'No 8D sheets in active filter.'
          }
          insightHighlight={formatIndianRupeesCompact(totalSavings)}
        >
          {(isExpanded) => (
            <div className={`grid grid-cols-1 sm:grid-cols-3 ${isExpanded ? 'gap-6 text-sm flex-1 min-h-0 h-full' : 'gap-3 text-xs'} font-mono`}>
              {/* Column 1: Plants */}
              <div className="space-y-2 flex flex-col min-h-0">
                <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#005EB8] border-b border-slate-200`}>
                  1. Manufacturing Plant
                </div>
                <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                  {plantDonutData.map(p => {
                    const active = activeDecompPlant === p.name;
                    return (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setDecompPlant(p.name);
                          setDecompStation(null);
                        }}
                        className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                          active
                            ? 'bg-[#051C2C] text-white border-[#051C2C] font-black shadow-2xs'
                            : darkTheme
                            ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                            : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="truncate">{p.name}</span>
                          <span className={active ? 'text-sky-300 shrink-0' : 'text-[#005EB8] shrink-0'}>{p.value}</span>
                        </div>
                        <div className={`${isExpanded ? 'text-xs mt-1' : 'text-xs mt-0.5'} opacity-80`}>
                          {formatIndianRupeesCompact(p.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Stations inside Selected Plant */}
              <div className="space-y-2 flex flex-col min-h-0">
                <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#0284C7] border-b border-slate-200 truncate`}>
                  2. Line / Station ({activeDecompPlant || 'â€”'})
                </div>
                <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                  {decompStations.map(st => {
                    const active = activeDecompStation === st.name;
                    return (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => setDecompStation(st.name)}
                        className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                          active
                            ? 'bg-[#005EB8] text-white border-[#005EB8] font-black shadow-2xs'
                            : darkTheme
                            ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                            : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="truncate">{st.name}</span>
                          <span className="shrink-0">{st.count}</span>
                        </div>
                        <div className={`${isExpanded ? 'text-xs mt-1' : 'text-xs mt-0.5'} opacity-80`}>
                          {formatIndianRupeesCompact(st.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column 3: Component 8D Sheets */}
              <div className="space-y-2 flex flex-col min-h-0">
                <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#0D9488] border-b border-slate-200`}>
                  3. 8D Reports (Click to Open)
                </div>
                <div className={`space-y-2 ${isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-56 overflow-y-auto'} pr-1`}>
                  {decompReports.map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onSelectReport(r);
                        if (onInspectReport) onInspectReport(r);
                      }}
                      className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                        darkTheme
                          ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                          : 'bg-white hover:bg-[#EFF6FF] border-[#CBD5E1] text-[#051C2C]'
                      }`}
                    >
                      <div className={`flex items-center justify-between ${isExpanded ? 'text-xs' : 'text-xs'} font-black`}>
                        <span className="text-[#005EB8] truncate">{r.ppsrNo}</span>
                        <span className="text-[#0D9488] shrink-0">{formatIndianRupeesCompact(getReportSavings(r))}</span>
                      </div>
                      <div className={`${isExpanded ? 'text-sm mt-1' : 'text-xs mt-0.5'} font-bold truncate`}>{r.productComponent || r.title}</div>
                      <div className={`${isExpanded ? 'text-xs' : 'text-xs'} text-slate-500 truncate`}>
                        Lead: {cleanLeaderName(r.projectLeader || r.leadOwner)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </PowerBiVisualCard>

        {/* Right 6 Cols: Plant Ã— 6M Ishikawa Cross-Tab Matrix */}
        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="8. Plant Ã— 6M Root-Cause Matrix & Annualized Savings Data Bars"
          badge="6M CROSS-TAB MATRIX"
          accentColor="emerald"
          insightText="Conditional heatmap reflects actual verified 6M Ishikawa root-cause distributions across each manufacturing unit."
          insightHighlight="6M Cause Pillars"
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto'}>
              <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                <thead>
                  <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Plant</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>8Ds</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Man</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mac</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mat</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mtd</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Mil</th>
                    <th className={`${isExpanded ? 'py-3.5 px-2.5' : 'py-2 px-1'} text-center`}>Msr</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Annual Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60">
                  {plantMatrixRows.map(row => {
                    const isSelected = selectedPlant === row.plant;
                    const barWidth = row.savings > 0 ? Math.max(8, Math.round((row.savings / maxPlantSavings) * 100)) : 0;
                    return (
                      <tr
                        key={row.plant}
                        onClick={() => setSelectedPlant(prev => (prev === row.plant ? 'ALL' : row.plant))}
                        className={`cursor-pointer transition ${
                          isSelected
                            ? 'bg-[#EFF6FF] dark:bg-sky-950/60 font-black'
                            : darkTheme
                            ? 'hover:bg-slate-800/60'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} font-black text-[#051C2C] dark:text-white`}>{row.plant}</td>
                        <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8]`}>{row.total}</td>
                        {(['Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'] as const).map(k => (
                          <td key={k} className={`${isExpanded ? 'py-4 px-2.5' : 'py-2 px-1'} text-center`}>
                            <span className={`inline-block ${isExpanded ? 'w-9 py-1.5 text-xs' : 'w-6 py-0.5 text-xs'} rounded-xs font-bold ${
                              row[k] >= 2
                                ? 'bg-[#051C2C] text-white'
                                : row[k] >= 1
                                ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                                : 'text-slate-300'
                            }`}>
                              {row[k]}
                            </span>
                          </td>
                        ))}
                        <td className={`${isExpanded ? 'py-4 px-4 min-w-[200px]' : 'py-2 px-2 min-w-[130px]'} text-right`}>
                          <div className="flex items-center justify-end gap-3">
                            <div className={`${isExpanded ? 'w-32 h-3' : 'w-16 h-2'} bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden`}>
                              <div className="h-full bg-[#0D9488]" style={{ width: `${barWidth}%` }} />
                            </div>
                            <span className="font-black text-[#0D9488] tabular-nums">
                              {formatIndianRupeesCompact(row.savings)}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {plantMatrixRows.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No plant breakdown data available for active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </PowerBiVisualCard>
      </div>
    </>
  );
};
