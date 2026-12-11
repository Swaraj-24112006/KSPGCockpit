import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  MessageSquare,
  Truck,
  Unlock,
  Zap
} from 'lucide-react';
import { Badge, Button, Td, Tr } from '../../../../ui';
import {
  FGWeekProductionCockpitItem,
  LineCapacityFGLoadItem,
  LineCapacitySummary,
  WeekDefinition
} from '../../types';
import { normalizeCapacityLineName } from '../../utils/lineCapacityEngine';

interface MondayReviewFGRowProps {
  fg: FGWeekProductionCockpitItem;
  isExpanded: boolean;
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  capacityFgByCode: Map<string, { line: LineCapacitySummary; fg: LineCapacityFGLoadItem }>;
  lineCapacityByName: Map<string, LineCapacitySummary>;
  onToggleFGExpand: (fgCode: string) => void;
  onOpenCapacityModal: () => void;
  onAutoFreezeSingleFG: (fg: FGWeekProductionCockpitItem) => void;
  onOpenDiscussModal: (fg: FGWeekProductionCockpitItem) => void;
  onOpenFreezeModal: (fg: FGWeekProductionCockpitItem) => void;
}

export const MondayReviewFGRow: React.FC<MondayReviewFGRowProps> = ({
  fg,
  isExpanded,
  selectedWeek,
  monthWeeks,
  capacityFgByCode,
  lineCapacityByName,
  onToggleFGExpand,
  onOpenCapacityModal,
  onAutoFreezeSingleFG,
  onOpenDiscussModal,
  onOpenFreezeModal
}) => {
  const isFrozen = fg.freezeStatus === 'FROZEN';
  const netGap = Math.max(0, fg.totalWeekGrossTarget - fg.maxBuildableFGWithDeliveries);

  const priorPlanSum = fg.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.planTarget, 0);
  const priorActualSum = fg.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.actualProd, 0);
  const priorBacklogSum = fg.priorBacklog;

  const totalMonthlyPlan =
    fg.monthlyTarget || fg.allWeeksDetail.reduce((sum, w) => sum + w.planTarget, 0) || 1;
  const totalCompletedActual = priorActualSum + (fg.currentWeekActualProd || 0);
  const monthlyProgressPercent = Math.min(
    100,
    Math.round((totalCompletedActual / totalMonthlyPlan) * 100)
  );
  const progressExact = ((totalCompletedActual / totalMonthlyPlan) * 100).toFixed(1);
  const remainingMonthlyTarget = Math.max(0, totalMonthlyPlan - totalCompletedActual);

  const w3 = fg.allWeeksDetail.find((w) => w.weekNo === 3);
  const w4 = fg.allWeeksDetail.find((w) => w.weekNo === 4);
  const priorWeeksList = monthWeeks.filter((w) => w.weekNo < selectedWeek.weekNo);
  const priorWorkingDays =
    priorWeeksList.reduce((sum, w) => sum + (w.workingDays || w.daysCount || 6), 0) || 6;

  return (
    <Tr
      status={netGap > 0 ? 'danger' : undefined}
      className={`${isExpanded ? 'bg-sunken/70' : ''} ${isFrozen && netGap === 0 ? 'bg-ok-tint/20' : ''}`}
    >
      <Td className="text-center">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onToggleFGExpand(fg.fgCode)}
          title={isExpanded ? 'Collapse BOM' : 'Explode BOM and schedules'}
          aria-label={isExpanded ? 'Collapse BOM' : 'Explode BOM and schedules'}
        >
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </Button>
      </Td>

      <Td>
        {(() => {
          const fgCap = capacityFgByCode.get(fg.fgCode);
          const lineCap =
            fgCap?.line || lineCapacityByName.get(normalizeCapacityLineName(fg.line));
          const lostDays = fgCap?.fg.materialLostDays || 0;
          const bottleneck = fgCap?.fg.bottleneckComponentCode;
          return (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-code font-semibold text-ink text-sm">{fg.fgCode}</span>
              <Badge tone="neutral">
                <span className="font-code">{fg.line}</span>
              </Badge>
              {lostDays > 0 && (
                <button
                  type="button"
                  onClick={onOpenCapacityModal}
                  title={`Material shortage cuts ${lostDays} working day(s) on ${fg.line}${
                    bottleneck ? ` (Bottleneck: ${bottleneck})` : ''
                  }. Click for capacity pop-up.`}
                  className="text-xs px-1.5 py-0.5 rounded bg-danger-tint text-danger-ink border border-line font-semibold cursor-pointer tabular-nums"
                >
                  -{lostDays}d RM{bottleneck ? `: ${bottleneck}` : ''}
                </button>
              )}
              {lineCap && lineCap.criticality === 'CRITICAL' && (
                <button
                  type="button"
                  onClick={onOpenCapacityModal}
                  title={`${lineCap.line} is CRITICAL (${lineCap.requiredShiftsPerDay.toFixed(
                    1
                  )}/${lineCap.shiftsPerDay} shifts/day, ${lineCap.utilizationPct.toFixed(0)}%)`}
                  className="text-xs px-1.5 py-0.5 rounded bg-warn-tint text-warn-ink border border-line font-semibold cursor-pointer tabular-nums"
                >
                  {lineCap.requiredShiftsPerDay.toFixed(1)}s/d
                </button>
              )}
              {fg.customerName && (
                <Badge tone="info">
                  <span className="truncate max-w-[100px]" title={`Customer: ${fg.customerName}`}>
                    {fg.customerName}
                  </span>
                </Badge>
              )}
            </div>
          );
        })()}
      </Td>

      <Td className="text-ink font-medium text-sm truncate max-w-[220px]">
        <span title={fg.fgDescription}>{fg.fgDescription}</span>
      </Td>

      <Td className="min-w-[160px] max-w-[190px]">
        <div
          className="flex flex-col gap-1.5"
          title={`Monthly Plan Completion Summary for ${fg.fgCode}:\n• Total Monthly Target: ${totalMonthlyPlan.toLocaleString()} units\n• Mvt 101 Completed to Date: ${totalCompletedActual.toLocaleString()} units (${progressExact}%)\n• Remaining to Build: ${remainingMonthlyTarget.toLocaleString()} units\n• Prior Weeks Actual (101): ${priorActualSum.toLocaleString()} units\n• Current Week Actual (101): ${(fg.currentWeekActualProd || 0).toLocaleString()} units\n• Breakdown: ${fg.allWeeksDetail
            .map((w) => `W${w.weekNo}: ${w.actualProd.toLocaleString()} / ${w.planTarget.toLocaleString()}`)
            .join(' | ')}`}
        >
          <div className="flex items-center justify-between text-xs tabular-nums leading-tight">
            <span className="text-ink font-semibold truncate">
              {totalCompletedActual.toLocaleString()} / {totalMonthlyPlan.toLocaleString()}
            </span>
            <Badge
              tone={
                monthlyProgressPercent >= 75
                  ? 'ok'
                  : monthlyProgressPercent >= 30
                  ? 'info'
                  : 'warn'
              }
            >
              <span className="tabular-nums">{monthlyProgressPercent}%</span>
            </Badge>
          </div>

          <div className="w-full bg-sunken h-2 rounded overflow-hidden flex border border-line">
            <div
              className={`h-full rounded ${
                monthlyProgressPercent >= 75
                  ? 'bg-ok'
                  : monthlyProgressPercent >= 30
                  ? 'bg-brand'
                  : 'bg-warn'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, monthlyProgressPercent))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs tabular-nums text-ink-muted leading-none pt-0.5">
            <span title={`Current run rate: ${fg.currentDailyRate} units/day`}>
              Cur:{' '}
              <span className="font-semibold text-ink">
                {fg.currentDailyRate > 0 ? `${fg.currentDailyRate}/d` : '-'}
              </span>
            </span>
            <span
              title={`Asking run rate: ${fg.askingDailyRate} units/day`}
              className={fg.ratePaceGap > 0 ? 'text-warn-ink font-semibold' : 'text-ok-ink font-semibold'}
            >
              Ask: {fg.askingDailyRate}/d
            </span>
          </div>
        </div>
      </Td>

      <Td numeric className="text-ink-muted text-sm">
        <span
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown
                  .map((pw) => `W${pw.weekNo} Plan: ${pw.planTarget.toLocaleString()} units`)
                  .join('\n')
              : 'No prior weeks in current month'
          }
        >
          {priorPlanSum > 0 ? priorPlanSum.toLocaleString() : '-'}
        </span>
      </Td>

      <Td numeric className="text-ink font-medium text-sm">
        <span
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown
                  .map(
                    (pw) =>
                      `W${pw.weekNo} Actual 101 Receipts: ${pw.actualProd.toLocaleString()} units`
                  )
                  .join('\n')
              : 'No prior week 101 receipts'
          }
        >
          {priorActualSum > 0 ? priorActualSum.toLocaleString() : '-'}
        </span>
      </Td>

      <Td numeric className="text-sm">
        <span
          className={`tabular-nums font-semibold px-2 py-0.5 rounded ${
            priorBacklogSum > 0 ? 'text-warn-ink bg-warn-tint' : 'text-ink-muted'
          }`}
          title={
            fg.priorWeeksBreakdown.length > 0
              ? fg.priorWeeksBreakdown
                  .map(
                    (pw) =>
                      `W${pw.weekNo}: Plan ${pw.planTarget.toLocaleString()} - Actual ${pw.actualProd.toLocaleString()} = Backlog ${pw.backlog.toLocaleString()}`
                  )
                  .join('\n')
              : 'No prior week backlog in current month'
          }
        >
          {priorBacklogSum > 0 ? priorBacklogSum.toLocaleString() : '0'}
        </span>
      </Td>

      <Td numeric className="text-ink font-medium text-sm">
        {fg.currentWeekPlanTarget.toLocaleString()}
      </Td>

      <Td numeric className="font-semibold text-ink bg-sunken text-sm">
        {fg.totalWeekGrossTarget.toLocaleString()}
      </Td>

      <Td numeric className="bg-brand-tint/30 border-x border-line">
        <div
          className="flex flex-col items-end"
          title={`Current run rate for ${fg.fgCode}:\n• Produced to date (101): ${totalCompletedActual.toLocaleString()} units\n• Operating days elapsed: ${priorWorkingDays} days\n• Daily run rate: ${fg.currentDailyRate.toLocaleString()} units/day\n• Weekly pace: ${priorActualSum.toLocaleString()} units/wk`}
        >
          <div className="flex items-baseline gap-1">
            <span className="tabular-nums font-semibold text-ink text-sm">
              {fg.currentDailyRate > 0 ? fg.currentDailyRate.toLocaleString() : '-'}
            </span>
            <span className="text-xs text-ink-muted">/day</span>
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            {priorActualSum > 0 ? `${priorActualSum.toLocaleString()}/wk` : 'No output'}
          </span>
        </div>
      </Td>

      <Td numeric className="bg-warn-tint/30 border-r border-line">
        <div
          className="flex flex-col items-end"
          title={`Asking rate for ${fg.fgCode}:\n• Week ${selectedWeek.weekNo} gross target: ${fg.totalWeekGrossTarget.toLocaleString()} units\n• Week operating days: ${selectedWeek.workingDays || selectedWeek.daysCount || 6} days\n• Weekly asking rate: ${fg.askingDailyRate.toLocaleString()} units/day\n• Monthly balance target: ${remainingMonthlyTarget.toLocaleString()} units\n• Month asking rate: ${fg.monthlyAskingDailyRate.toLocaleString()} units/day\n• Pace gap: ${fg.ratePaceGap > 0 ? `Shortfall of +${fg.ratePaceGap.toLocaleString()}/day vs current pace` : 'Current pace is on track'}`}
        >
          <div className="flex items-baseline gap-1">
            <span className="tabular-nums font-semibold text-ink text-sm">
              {fg.askingDailyRate.toLocaleString()}
            </span>
            <span className="text-xs text-ink-muted">/day</span>
          </div>
          {fg.currentDailyRate === 0 ? (
            <Badge tone="danger">Line idle</Badge>
          ) : fg.ratePaceGap > 0 ? (
            <Badge tone="warn">
              <span className="tabular-nums">+{fg.ratePaceGap.toLocaleString()}/d</span>
            </Badge>
          ) : (
            <Badge tone="ok">On track</Badge>
          )}
        </div>
      </Td>

      <Td numeric>
        <span
          className={`tabular-nums font-semibold text-sm ${
            netGap > 0 ? 'text-danger-ink bg-danger-tint px-2 py-0.5 rounded' : 'text-ok-ink'
          }`}
          title={
            netGap > 0
              ? `Shortage gap: vendor delivery commitments leave an unfulfilled gap of ${netGap.toLocaleString()} units.`
              : 'No deficit gap: on-hand stock + scheduled inward fulfills weekly gross target.'
          }
        >
          {netGap > 0 ? `-${netGap.toLocaleString()}` : '0'}
        </span>
      </Td>

      <Td numeric className="text-center text-ink text-sm">
        <div
          className="flex flex-col items-center"
          title={`Week 3 Plan: ${w3?.planTarget.toLocaleString()} units`}
        >
          <span>{w3 ? w3.planTarget.toLocaleString() : '-'}</span>
          {fg.hasNextWeekRisk && (
            <div className="mt-1">
              <Badge tone="warn">
                <span
                  title={`Next week (W3) shortage alert: ${fg.nextWeekCriticalCount} component(s) face deficits next week. Bottleneck: ${fg.nextWeekBottleneckDesc}`}
                >
                  Deficit
                </span>
              </Badge>
            </div>
          )}
        </div>
      </Td>

      <Td numeric className="text-center text-ink text-sm">
        <span title={`Week 4 Plan: ${w4?.planTarget.toLocaleString()} units`}>
          {w4 ? w4.planTarget.toLocaleString() : '-'}
        </span>
      </Td>

      <Td className="text-center">
        {fg.fgHealthStatus === 'CLEAR_SEAMLESS' && (
          <Badge tone="ok">
            <span
              className="inline-flex items-center gap-1"
              title="Stock on-hand + confirmed vendor delivery is 100% adequate. Line ready for production."
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Seamless
            </span>
          </Badge>
        )}
        {fg.fgHealthStatus === 'SCHEDULE_ON_TRACK' && (
          <Badge tone="info">
            <span
              className="inline-flex items-center gap-1"
              title="Stock is short, but confirmed vendor inward arrives in time to fulfill 100% of weekly target."
            >
              <Truck className="w-3.5 h-3.5" />
              On-track
            </span>
          </Badge>
        )}
        {fg.fgHealthStatus === 'INADEQUATE_SCHEDULE' && (
          <Badge tone="danger">
            <span
              className="inline-flex items-center gap-1"
              title={`Inadequate delivery: shortfall of ${netGap.toLocaleString()} units. Requires Monday review escalation.`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Inadequate
            </span>
          </Badge>
        )}
      </Td>

      <Td className="text-center">
        {isFrozen ? (
          <Badge tone={fg.frozenBy?.includes('System Auto') ? 'ok' : 'info'}>
            <span
              className="inline-flex items-center gap-1"
              title={`Plan frozen by ${fg.frozenBy || 'Planner'} at ${
                fg.frozenAt || '08:30'
              }. Shared BOM components reserved.`}
            >
              <Lock className="w-3 h-3" />
              {fg.frozenBy?.includes('System Auto') ? 'Auto-frozen' : 'Frozen'}
            </span>
          </Badge>
        ) : fg.criticalComponentsCount === 0 &&
          fg.maxBuildableFGWithDeliveries >= fg.totalWeekGrossTarget ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={Zap}
            onClick={() => onAutoFreezeSingleFG(fg)}
            title="System rule: 100% components available. 1-click auto-freeze without review discussion."
          >
            Auto-freeze
          </Button>
        ) : (
          <Badge tone="neutral">
            <span title="Plan is in draft review state. Click 'Freeze' to lock.">Draft</span>
          </Badge>
        )}
      </Td>

      <Td className="text-right">
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={MessageSquare}
            onClick={() => onOpenDiscussModal(fg)}
            title="Record discussion minutes, category buyer actions, or plant escalation"
          >
            Discuss
          </Button>

          <Button
            type="button"
            variant={isFrozen ? 'secondary' : 'primary'}
            size="sm"
            icon={isFrozen ? Unlock : Lock}
            onClick={() => onOpenFreezeModal(fg)}
            title={isFrozen ? 'Unfreeze this plan' : 'Freeze plan and reserve common parts'}
          >
            {isFrozen ? 'Unfreeze' : 'Freeze'}
          </Button>
        </div>
      </Td>
    </Tr>
  );
};
