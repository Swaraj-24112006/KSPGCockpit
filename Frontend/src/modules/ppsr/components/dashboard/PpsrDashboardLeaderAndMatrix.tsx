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
import { Badge, Button, EmptyState, Table, Th, Tr, Td, TableEmpty } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../../lib/format';
import { PpsrChartCard } from './PpsrChartCard';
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PpsrChartCard
          className="lg:col-span-7"
          title="6. Project leader 8D count & annualized savings"
          badge="Leaderboard"
          insightText={
            leaderLeaderboard[0]
              ? `#1 solver ${leaderLeaderboard[0].name} leads with ${leaderLeaderboard[0].total} 8D(s) (${leaderLeaderboard[0].closed} closed) and ${formatIndianRupeesCompact(leaderLeaderboard[0].savings)} annual savings.`
              : 'No leader activity recorded in active filter.'
          }
          insightHighlight={`${leaderLeaderboard.length} project leaders`}
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
              {leaderLeaderboard.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <EmptyState title="No leader records in active filter" />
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
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={isExpanded ? 68 : 52}
                    />
                    <YAxis
                      yAxisId="left"
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tickFormatter={(v) => `₹${v}L`}
                      tick={{ fontSize: 12, fill: 'var(--color-ok)' }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-overlay text-xs space-y-1">
                            <div className="font-semibold border-b border-line pb-1">
                              Rank #{d.rank} · {d.name} ({d.cft})
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-ink-muted">Total 8D reports:</span>
                              <span className="font-semibold tabular-nums">{d.total}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-ink-muted">Closed 8Ds:</span>
                              <span className="font-semibold text-brand-ink tabular-nums">{d.closed}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-ink-muted">Annualized savings:</span>
                              <span className="font-semibold text-ok-ink tabular-nums">{formatIndianRupees(d.savings)}</span>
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
                      fill="var(--color-brand)"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[0, 0, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="active"
                      stackId="ldr"
                      name="Active / in-progress"
                      fill="var(--color-warn)"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedLeader(prev => (prev === d.name ? 'ALL' : d.name))}
                    >
                      <LabelList
                        dataKey="total"
                        position="top"
                        style={{ fill: 'var(--color-ink)', fontSize: 12, fontWeight: 600 }}
                      />
                    </Bar>
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="savingsLakh"
                      name="Annual savings (₹ Lakh)"
                      stroke="var(--color-ok)"
                      strokeWidth={isExpanded ? 3 : 2}
                      dot={{ r: isExpanded ? 5 : 4, fill: 'var(--color-ok)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </PpsrChartCard>

        <PpsrChartCard
          className="lg:col-span-5"
          title="7. Problem solver ranking register"
          badge="Ranked"
          insightText="Open a leader dossier to review all their 8D reports."
          insightHighlight={`${leaderLeaderboard.length} ranked`}
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
              <Table>
                <thead>
                  <tr>
                    <Th>Rank</Th>
                    <Th>Project leader</Th>
                    <Th>CFT / zone</Th>
                    <Th numeric>8D reports</Th>
                    <Th numeric>Annual saved</Th>
                    <Th className="text-right">Action</Th>
                  </tr>
                </thead>
                <tbody>
                  {leaderLeaderboard.map((ldr) => {
                    const isSelected = selectedLeader === ldr.name;
                    return (
                      <Tr key={ldr.name} className={isSelected ? 'bg-brand-tint/60' : undefined}>
                        <Td className="font-semibold tabular-nums">#{ldr.rank}</Td>
                        <Td
                          onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                          className="font-semibold cursor-pointer hover:underline text-ink"
                        >
                          {ldr.name}
                        </Td>
                        <Td>
                          <Badge tone="neutral">{ldr.cft}</Badge>
                        </Td>
                        <Td numeric className="font-semibold text-brand-ink">
                          {ldr.total} <span className="text-ink-muted font-normal">({ldr.closed} closed)</span>
                        </Td>
                        <Td numeric className="font-semibold text-ok-ink">
                          {formatIndianRupeesCompact(ldr.savings)}
                        </Td>
                        <Td className="text-right">
                          <Button size="sm" variant="secondary" onClick={() => setInspectLeaderModal(ldr.name)}>
                            Dossier
                          </Button>
                        </Td>
                      </Tr>
                    );
                  })}
                  {leaderLeaderboard.length === 0 && (
                    <TableEmpty colSpan={6}>No project leaders match active filters.</TableEmpty>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </PpsrChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PpsrChartCard
          className="lg:col-span-6"
          title="8. Root-cause decomposition tree"
          badge="Breakdown"
          insightText={
            activeDecompPlant
              ? `Tracing ${activeDecompPlant} → ${activeDecompStation || 'All stations'} (${decompReports.length} 8D sheets).`
              : 'No 8D sheets in active filter.'
          }
          insightHighlight={formatIndianRupeesCompact(totalSavings)}
        >
          {(isExpanded) => (
            <div className={cx('grid grid-cols-1 sm:grid-cols-3 text-xs', isExpanded ? 'gap-6 flex-1 min-h-0 h-full' : 'gap-3')}>
              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-ink border-b border-line pb-1.5">
                  1. Manufacturing plant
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
                        className={cx(
                          'w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer',
                          active
                            ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                            : 'bg-surface text-ink border-line hover:bg-sunken font-medium'
                        )}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="truncate">{p.name}</span>
                          <span className="tabular-nums shrink-0">{p.value}</span>
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                          {formatIndianRupeesCompact(p.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-ink border-b border-line pb-1.5 truncate">
                  2. Line / station ({activeDecompPlant || '—'})
                </div>
                <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                  {decompStations.map(st => {
                    const active = activeDecompStation === st.name;
                    return (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => setDecompStation(st.name)}
                        className={cx(
                          'w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer',
                          active
                            ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                            : 'bg-surface text-ink border-line hover:bg-sunken font-medium'
                        )}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="truncate">{st.name}</span>
                          <span className="tabular-nums shrink-0">{st.count}</span>
                        </div>
                        <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                          {formatIndianRupeesCompact(st.savings)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 flex flex-col min-h-0">
                <div className="text-xs font-semibold text-ink border-b border-line pb-1.5">
                  3. 8D reports
                </div>
                <div className={cx('space-y-2 pr-1', isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-56 overflow-y-auto')}>
                  {decompReports.map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onSelectReport(r);
                        if (onInspectReport) onInspectReport(r);
                      }}
                      className="w-full text-left p-2.5 rounded-md border border-line bg-surface hover:bg-sunken text-ink transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold gap-2">
                        <span className="font-code text-brand-ink truncate">{r.ppsrNo}</span>
                        <span className="text-ok-ink shrink-0 tabular-nums">{formatIndianRupeesCompact(getReportSavings(r))}</span>
                      </div>
                      <div className="text-xs font-medium mt-0.5 truncate">{r.productComponent || r.title}</div>
                      <div className="text-xs text-ink-muted truncate">
                        Lead: {cleanLeaderName(r.projectLeader || r.leadOwner)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </PpsrChartCard>

        <PpsrChartCard
          className="lg:col-span-6"
          title="9. Plant × 6M root-cause matrix"
          badge="6M pillars"
          insightText="Matrix summarizes verified 6M Ishikawa root-cause counts across each manufacturing unit."
          insightHighlight="6M cause breakdown"
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto'}>
              <Table>
                <thead>
                  <tr>
                    <Th>Plant</Th>
                    <Th numeric>8Ds</Th>
                    <Th className="text-center">Man</Th>
                    <Th className="text-center">Mac</Th>
                    <Th className="text-center">Mat</Th>
                    <Th className="text-center">Mtd</Th>
                    <Th className="text-center">Mil</Th>
                    <Th className="text-center">Msr</Th>
                    <Th numeric>Annual savings</Th>
                  </tr>
                </thead>
                <tbody>
                  {plantMatrixRows.map(row => {
                    const isSelected = selectedPlant === row.plant;
                    const barWidth = row.savings > 0 ? Math.max(8, Math.round((row.savings / maxPlantSavings) * 100)) : 0;
                    return (
                      <Tr
                        key={row.plant}
                        onClick={() => setSelectedPlant(prev => (prev === row.plant ? 'ALL' : row.plant))}
                        className={cx('cursor-pointer', isSelected && 'bg-brand-tint/60')}
                      >
                        <Td className="font-semibold text-ink">{row.plant}</Td>
                        <Td numeric className="font-semibold text-brand-ink">{row.total}</Td>
                        {(['Man', 'Machine', 'Material', 'Method', 'Milieu', 'Measure'] as const).map(k => (
                          <Td key={k} className="text-center tabular-nums">
                            <span className={cx(
                              'inline-block px-2 py-0.5 rounded-sm text-xs font-medium',
                              row[k] >= 2
                                ? 'bg-brand text-white'
                                : row[k] >= 1
                                ? 'bg-brand-tint text-brand-ink'
                                : 'text-ink-faint'
                            )}>
                              {row[k]}
                            </span>
                          </Td>
                        ))}
                        <Td numeric className="min-w-[140px]">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-16 h-2 bg-sunken rounded-full overflow-hidden">
                              <div className="h-full bg-ok" style={{ width: `${barWidth}%` }} />
                            </div>
                            <span className="font-semibold text-ok-ink tabular-nums">
                              {formatIndianRupeesCompact(row.savings)}
                            </span>
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
                  {plantMatrixRows.length === 0 && (
                    <TableEmpty colSpan={9}>No plant breakdown data available for active filters.</TableEmpty>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </PpsrChartCard>
      </div>
    </>
  );
};
