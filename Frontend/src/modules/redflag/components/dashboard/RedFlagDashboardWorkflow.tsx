import React from 'react';
import { Activity, Clock } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Banner, Button, Card, Stat } from '../../../../ui';

interface RedFlagDashboardKpiRowProps {
  totalCount: number;
  criticalCount: number;
  stage1PendingTargetCount: number;
  timeGapAvgLabel: string;
  timeGapSlaPct: number;
  totalQuarantinedWIP: number;
  totalSortingInspected: number;
  stage2PendingQualityCount: number;
  inSustenanceCount: number;
  closedCount: number;
  sustenancePassRate: number;
  linkedPpsrCount: number;
  linkedKaizenCount: number;
  linkedFiveSCount: number;
}

export function RedFlagDashboardKpiRow(p: RedFlagDashboardKpiRowProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      <Stat label="Total raised" value={p.totalCount} hint={`${p.criticalCount} critical`} />
      <Stat
        label="At target person"
        value={p.stage1PendingTargetCount}
        tone={p.stage1PendingTargetCount > 0 ? 'danger' : 'ok'}
        hint="Awaiting T1 photo"
      />
      <Stat
        label="Avg T0→T1 gap"
        value={p.timeGapAvgLabel}
        tone={p.timeGapSlaPct >= 80 ? 'ok' : 'warn'}
        hint={`${p.timeGapSlaPct}% SLA`}
      />
      <Stat
        label="Quarantined WIP"
        value={p.totalQuarantinedWIP}
        tone="warn"
        hint={`${p.totalSortingInspected} pcs sorted`}
      />
      <Stat
        label="At quality (QA)"
        value={p.stage2PendingQualityCount}
        tone={p.stage2PendingQualityCount > 0 ? 'warn' : 'ok'}
        hint="Pending QA sign-off"
      />
      <Stat
        label="3M sustenance"
        value={p.inSustenanceCount}
        tone="warn"
        hint="90d watch open"
      />
      <Stat
        label="Closed (90d ok)"
        value={p.closedCount}
        tone="ok"
        hint={`${p.sustenancePassRate}% pass rate`}
      />
      <Stat
        label="Linked actions"
        value={p.linkedPpsrCount + p.linkedKaizenCount + p.linkedFiveSCount}
        hint={`${p.linkedPpsrCount} 8D · ${p.linkedKaizenCount} KZ · ${p.linkedFiveSCount} 5S`}
      />
    </div>
  );
}

interface RedFlagDashboardWorkflowProps {
  filteredFlags: RedFlag[];
  totalCount: number;
  stage1PendingTargetCount: number;
  stage2VerifiedContainmentCount: number;
  inSustenanceCount: number;
  containmentRate: number;
  totalQuarantinedWIP: number;
  totalSortingInspected: number;
  totalSortingOk: number;
  totalSortingRejected: number;
  timeGapStats: {
    avgLabel: string;
    slaCompliancePct: number;
    buckets: { under30m: number; from30to60m: number; from60to120m: number; over120m: number; pending: number };
  };
  onOpenWorkflowStage?: (rf: RedFlag | null, stage: 'initiator' | 'target' | 'quality') => void;
}

export function RedFlagDashboardWorkflow({
  filteredFlags,
  totalCount,
  stage1PendingTargetCount,
  stage2VerifiedContainmentCount,
  inSustenanceCount,
  containmentRate,
  totalQuarantinedWIP,
  totalSortingInspected,
  totalSortingOk,
  totalSortingRejected,
  timeGapStats,
  onOpenWorkflowStage
}: RedFlagDashboardWorkflowProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card padding="md" className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-danger" />
            <h3 className="text-sm font-semibold text-ink">
              3-Actor shopfloor workflow pipeline
            </h3>
          </div>
          <Badge tone="neutral">Containment rate: {containmentRate}%</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card padding="md" stripe="danger" className="flex flex-col justify-between space-y-3 bg-sunken">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Badge tone="danger">Stage 1 · Initiator</Badge>
                <span className="text-xs text-danger-ink">T0 photo</span>
              </div>
              <h4 className="text-xs font-semibold text-ink pt-1">Raise &amp; defect evidence</h4>
              <div className="text-2xl font-semibold text-ink tabular-nums">{totalCount}</div>
            </div>
            {onOpenWorkflowStage && (
              <Button type="button" size="sm" variant="danger" className="w-full" onClick={() => onOpenWorkflowStage(null, 'initiator')}>
                Open initiator form
              </Button>
            )}
          </Card>

          <Card padding="md" stripe="warn" className="flex flex-col justify-between space-y-3 bg-sunken">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Badge tone="warn">Stage 2 · Target</Badge>
                <span className="text-xs text-warn-ink">T1 photo</span>
              </div>
              <h4 className="text-xs font-semibold text-ink pt-1">Containment &amp; quarantine</h4>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-semibold text-ink">{totalCount - stage1PendingTargetCount} / {totalCount}</span>
                <span className="text-xs font-medium text-danger-ink">({stage1PendingTargetCount} open)</span>
              </div>
              <p className="text-xs text-ink-muted leading-snug">
                Target owner quarantines WIP ({totalQuarantinedWIP} pcs) and uploads T1 containment photo.
              </p>
            </div>
            {onOpenWorkflowStage && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() => onOpenWorkflowStage(filteredFlags.find(r => r.status === 'Open') || filteredFlags[0] || null, 'target')}
              >
                Open target form
              </Button>
            )}
          </Card>

          <Card padding="md" stripe="ok" className="flex flex-col justify-between space-y-3 bg-sunken">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Badge tone="ok">Stage 3 · Quality</Badge>
                <span className="text-xs text-ok-ink">90d audit</span>
              </div>
              <h4 className="text-xs font-semibold text-ink pt-1">QA verify &amp; 3M sustenance</h4>
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-semibold text-ink">{stage2VerifiedContainmentCount}</span>
                <span className="text-xs font-medium text-brand-ink">({inSustenanceCount} in 3M)</span>
              </div>
            </div>
            {onOpenWorkflowStage && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                className="w-full"
                onClick={() => onOpenWorkflowStage(filteredFlags.find(r => r.status === 'Contained') || filteredFlags[0] || null, 'quality')}
              >
                Open quality verify
              </Button>
            )}
          </Card>
        </div>

        <div className="p-3.5 bg-sunken border border-line rounded-lg grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-ink-muted block">Suspect WIP quarantined</span>
            <span className="text-base font-semibold text-danger-ink tabular-nums">{totalQuarantinedWIP} pcs</span>
          </div>
          <div>
            <span className="text-ink-muted block">100% sorting inspected</span>
            <span className="text-base font-semibold text-ink tabular-nums">{totalSortingInspected} pcs</span>
          </div>
          <div>
            <span className="text-ink-muted block">Sorting OK released</span>
            <span className="text-base font-semibold text-ok-ink tabular-nums">{totalSortingOk} pcs</span>
          </div>
          <div>
            <span className="text-ink-muted block">Rejected / scrap</span>
            <span className="text-base font-semibold text-warn-ink tabular-nums">{totalSortingRejected} pcs</span>
          </div>
        </div>
      </Card>

      <Card padding="md" className="lg:col-span-5 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-warn" />
              <h3 className="text-sm font-semibold text-ink">
                T0 → T1 time-gap SLA
              </h3>
            </div>
            <Badge tone="warn">Target SLA: &lt; 2 hours</Badge>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Rapid response (≤ 30 mins)', count: timeGapStats.buckets.under30m, color: 'bg-ok' },
              { label: 'Standard shift response (31 – 60 mins)', count: timeGapStats.buckets.from30to60m, color: 'bg-brand' },
              { label: 'Within 2-hour SLA (61 – 120 mins)', count: timeGapStats.buckets.from60to120m, color: 'bg-warn' },
              { label: 'SLA exceeded (> 120 mins gap)', count: timeGapStats.buckets.over120m, color: 'bg-danger' },
              { label: 'Awaiting target containment (Open)', count: timeGapStats.buckets.pending, color: 'bg-ink-faint' }
            ].map(row => {
              const pct = totalCount > 0 ? Math.round((row.count / totalCount) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink">{row.label}</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {row.count} <span className="text-ink-muted font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-sunken rounded-xs overflow-hidden">
                    <div className={`h-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <Banner
          tone="warn"
          title={`Mean Time To Contain (MTTC): ${timeGapStats.avgLabel}`}
          action={<Badge tone="ok">{timeGapStats.slaCompliancePct}% SLA</Badge>}
        >
          Measured from Initiator T0 photo to Target Person T1 containment photo.
        </Banner>
      </Card>
    </div>
  );
}
