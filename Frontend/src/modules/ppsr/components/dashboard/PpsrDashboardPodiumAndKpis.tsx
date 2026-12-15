import React from 'react';
import { PpsrReport } from '../../../../types';
import {
  Trophy,
  Crown,
  X
} from 'lucide-react';
import { Card, Badge, Button, Stat, EmptyState } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { formatIndianRupeesCompact } from '../../../../lib/format';
import { cleanLeaderName, getReportSavings } from './ppsrDashboardUtils';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardPodiumAndKpisProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
}

export const PpsrDashboardPodiumAndKpis: React.FC<PpsrDashboardPodiumAndKpisProps> = ({
  data,
  analytics,
  onSelectReport,
  onInspectReport
}) => {
  const {
    selectedYear,
    selectedLeader,
    setSelectedLeader,
    selectedStatus,
    setSelectedStatus,
    setSelectedPlant,
    setInspectLeaderModal
  } = data;

  const {
    isPre2026YearSelected,
    selectedStaticRow,
    top3LeaderToppers,
    top3RoiReports,
    plantZoneToppers,
    totalCount,
    closedCount,
    openCount,
    inProgressCount,
    activeCount,
    closureRatePct,
    costedReports,
    totalSavings,
    avgSavingsPerReport,
    avgBeforeDefectPct,
    avgAfterDefectPct,
    defectReductionPct,
    stdVerifiedCount,
    stdLoggedCount,
    readAcrossCount,
    stdCompliancePct
  } = analytics;

  return (
    <>
      <Card className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-2.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-brand shrink-0" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-ink">
              Top 8D problem solvers &amp; savings leaders
            </h2>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedLeader !== 'ALL' && (
              <Button size="sm" variant="primary" icon={X} onClick={() => setSelectedLeader('ALL')}>
                Topper: {selectedLeader}
              </Button>
            )}
            {selectedStatus !== 'ALL' && (
              <Button size="sm" variant="secondary" icon={X} onClick={() => setSelectedStatus('ALL')}>
                Status: {selectedStatus}
              </Button>
            )}
            <span className="text-xs text-ink-muted">
              Ranked by closed 8Ds, active leads &amp; verified annual savings
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {top3LeaderToppers.map((ldr, idx) => {
            const isSelected = selectedLeader === ldr.name;
            const rankLabel = idx === 0 ? 'Rank #1' : idx === 1 ? 'Rank #2' : 'Rank #3';
            const rejSummary =
              ldr.beforePct !== null && ldr.afterPct !== null
                ? `${ldr.beforePct}% → ${ldr.afterPct}% rej`
                : 'Defect % pending';

            return (
              <Card
                key={ldr.name}
                stripe={isSelected ? 'brand' : undefined}
                className={cx(
                  'bg-sunken/40 flex flex-col justify-between',
                  isSelected && 'border-brand ring-1 ring-brand/30'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <Badge tone={idx === 0 ? 'ok' : 'neutral'}>{rankLabel}</Badge>
                    <span className="text-xs font-medium text-brand-ink truncate max-w-[96px]" title={ldr.cft}>
                      {ldr.cft}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 mt-2.5">
                    <div className="w-9 h-9 rounded-md bg-brand-tint text-brand-ink font-semibold text-xs flex items-center justify-center shrink-0">
                      {ldr.name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-ink truncate">{ldr.name}</h3>
                      <p className="text-xs text-ink-muted truncate">
                        {ldr.plant} · {rejSummary}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-line space-y-2">
                  <div className="flex items-end justify-between">
                    <div>
                      <span className="text-xs text-ink-muted block">8D reports</span>
                      <span className="text-sm font-semibold text-brand-ink tabular-nums">
                        {ldr.total} ({ldr.closed} closed)
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-ink-muted block">Annual saved</span>
                      <span className="text-xs font-semibold text-ok-ink tabular-nums">
                        {formatIndianRupeesCompact(ldr.savings)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant={isSelected ? 'primary' : 'secondary'}
                      className="flex-1"
                      onClick={() => setSelectedLeader(prev => (prev === ldr.name ? 'ALL' : ldr.name))}
                    >
                      {isSelected ? 'Filtered' : 'Filter board'}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setInspectLeaderModal(ldr.name)}
                      title="Open full problem solver dossier"
                    >
                      Dossier
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}

          {top3LeaderToppers.length === 0 && (
            <div className="lg:col-span-3 rounded-lg border border-line bg-sunken/40 flex items-center justify-center">
              <EmptyState
                title={
                  isPre2026YearSelected && selectedStaticRow
                    ? `Top solver (${selectedStaticRow.year}): ${selectedStaticRow.topProblemSolver}`
                    : 'No project leaders match filters'
                }
                body={
                  isPre2026YearSelected && selectedStaticRow
                    ? `${selectedStaticRow.activeLeaders} active problem solvers in baseline record.`
                    : 'Adjust the year, plant, or 6M cause filters to view leader rankings.'
                }
              />
            </div>
          )}

          {plantZoneToppers[0] ? (
            <Card
              onClick={() => !selectedStaticRow && setSelectedPlant(prev => (prev === plantZoneToppers[0].plant ? 'ALL' : plantZoneToppers[0].plant))}
              className="bg-sunken/40 cursor-pointer hover:bg-sunken/70 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="info">Top plant</Badge>
                  <Crown className="w-4 h-4 text-ink-muted" strokeWidth={1.75} />
                </div>
                <h3 className="text-base font-semibold text-ink mt-2 truncate" title={plantZoneToppers[0].plant}>
                  {plantZoneToppers[0].plant}
                </h3>
              </div>
              <div className="mt-3 pt-2.5 border-t border-line flex items-end justify-between">
                <div>
                  <span className="text-xs text-ink-muted block">Zone 8Ds</span>
                  <span className="text-sm font-semibold text-brand-ink tabular-nums">
                    {plantZoneToppers[0].total} reports
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-ink-muted block">Annual savings</span>
                  <span className="text-xs font-semibold text-ok-ink tabular-nums">
                    {formatIndianRupeesCompact(plantZoneToppers[0].savings)}
                  </span>
                </div>
              </div>
            </Card>
          ) : (
            <Card className="bg-sunken/40 flex items-center justify-center">
              <EmptyState title="No plant data in scope" />
            </Card>
          )}

          <Card className="bg-sunken/40 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Badge tone="info">Top ROI 8Ds</Badge>
                <span className="text-xs text-ink-muted">Audited savings</span>
              </div>
              {top3RoiReports.length > 0 ? (
                <div className="space-y-1.5">
                  {top3RoiReports.map((r, idx) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onSelectReport(r);
                        if (onInspectReport) onInspectReport(r);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-md border border-line bg-surface hover:bg-sunken text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="truncate font-medium text-ink">
                        #{idx + 1} <span className="font-code">{r.ppsrNo}</span> · {cleanLeaderName(r.projectLeader || r.leadOwner)}
                      </span>
                      <span className="font-semibold text-ok-ink shrink-0 tabular-nums">
                        {formatIndianRupeesCompact(getReportSavings(r))}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted py-3">
                  No audited cost savings logged in active scope yet.
                </p>
              )}
            </div>
          </Card>
        </div>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat
          label={selectedStaticRow ? `${selectedStaticRow.year} 8D PPSRs` : 'Live 8D PPSRs'}
          value={totalCount}
          hint={selectedStaticRow ? 'Static YoY' : (selectedYear === 'ALL' ? 'Live DB' : selectedYear)}
        />
        <Stat
          label="Closed & proven"
          value={closedCount}
          tone="ok"
          hint={`${closureRatePct}% closure rate`}
        />
        <Stat
          label="Annualized savings"
          value={formatIndianRupeesCompact(totalSavings)}
          tone="ok"
          hint={`${selectedStaticRow ? 'Per annum' : `${costedReports.length} costed`} · Avg ${formatIndianRupeesCompact(avgSavingsPerReport)}`}
        />
        <Stat
          label="Defect reduction"
          value={
            avgBeforeDefectPct !== null && avgAfterDefectPct !== null
              ? `${avgBeforeDefectPct}% → ${avgAfterDefectPct}%`
              : avgAfterDefectPct !== null
                ? `${avgAfterDefectPct}% rej`
                : 'Awaiting audit'
          }
          tone={defectReductionPct > 0 ? 'ok' : 'neutral'}
          hint={defectReductionPct > 0 ? `-${defectReductionPct}% reduction` : 'Target ≤ 0.5%'}
        />
        <Stat
          label="Active investigations"
          value={activeCount}
          tone={activeCount > 0 ? 'warn' : 'ok'}
          hint={`${openCount} open · ${inProgressCount} in-progress (${totalCount > 0 ? 100 - closureRatePct : 0}%)`}
        />
        <Stat
          label="MF std & read-across"
          value={`${stdCompliancePct}%`}
          hint={`Std ${stdVerifiedCount}/${totalCount} · Logged ${stdLoggedCount} · Yokoten ${readAcrossCount}`}
        />
      </div>
    </>
  );
};
