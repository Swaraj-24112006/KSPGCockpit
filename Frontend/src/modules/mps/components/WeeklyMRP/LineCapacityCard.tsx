import React from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Sun
} from 'lucide-react';
import { Badge, Banner, Button, Card, Table, Td, Th, Tr } from '../../../../ui';
import { CapacityCriticality, LineCapacitySummary } from '../../types';
import { formatMiniFactoryLabel } from '../../utils/lineCapacityEngine';

const CRITICALITY_BADGE: Record<
  CapacityCriticality,
  { tone: 'danger' | 'warn' | 'ok'; bar: string; stripe: 'danger' | 'warn' | 'ok'; label: string }
> = {
  CRITICAL: {
    tone: 'danger',
    bar: 'bg-danger',
    stripe: 'danger',
    label: 'Critical'
  },
  MEDIUM: {
    tone: 'warn',
    bar: 'bg-warn',
    stripe: 'warn',
    label: 'Medium'
  },
  LOW: {
    tone: 'ok',
    bar: 'bg-ok',
    stripe: 'ok',
    label: 'Low'
  }
};

interface LineCapacityCardProps {
  line: LineCapacitySummary;
  shiftsLimitPerDay: number;
  isExpanded: boolean;
  isToggling: boolean;
  canManage: boolean;
  hasDefinedWeeks: boolean;
  onToggleExpand: () => void;
  onToggleSunday: (lineName: string, enabled: boolean) => Promise<void>;
}

export const LineCapacityCard: React.FC<LineCapacityCardProps> = ({
  line,
  shiftsLimitPerDay,
  isExpanded,
  isToggling,
  canManage,
  hasDefinedWeeks,
  onToggleExpand,
  onToggleSunday
}) => {
  const style = CRITICALITY_BADGE[line.criticality];
  const isOverThree = line.requiredShiftsPerDay > shiftsLimitPerDay;
  const cappedBarWidth = Math.min(100, Math.max(0, line.utilizationPct));

  return (
    <Card stripe={style.stripe} className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-semibold text-ink">{line.line}</h3>
            <Badge tone="neutral">
              {formatMiniFactoryLabel(line.miniFactory)}
            </Badge>
            <Badge tone={style.tone}>
              {style.label}
              {isOverThree ? ` · >${shiftsLimitPerDay} shifts/day` : ''}
            </Badge>
          </div>
          <div className="text-xs text-ink-muted mt-1 flex items-center gap-2 flex-wrap tabular-nums">
            <span>{line.fgItems.length} FG(s) assigned</span>
            <span>·</span>
            <span>
              {line.materialLostDays > 0 ? (
                <span className="font-semibold text-danger-ink">
                  {line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d effective (-
                  {line.materialLostDays}d material delay)
                </span>
              ) : (
                <>
                  {line.workingDaysCount} working day{line.workingDaysCount !== 1 ? 's' : ''}
                </>
              )}{' '}
              ({line.sundayEnabled ? 'Sunday ON' : 'Sundays excluded'})
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <Button
            type="button"
            variant={line.sundayEnabled ? 'primary' : 'secondary'}
            size="sm"
            icon={Sun}
            loading={isToggling}
            disabled={
              !canManage || isToggling || !hasDefinedWeeks || line.line === 'Unassigned'
            }
            onClick={() => onToggleSunday(line.line, !line.sundayEnabled)}
            title={
              !hasDefinedWeeks
                ? 'Define calendar weeks for this month before toggling Sunday operation'
                : line.line === 'Unassigned'
                ? 'Assign an FG header and line before toggling Sunday operation'
                : canManage
                ? `Toggle Sunday operation for ${line.line} in W${line.weekNo}`
                : 'Production role required to toggle Sunday operation'
            }
          >
            Sunday: {line.sundayEnabled ? 'ON' : 'OFF'}
          </Button>
          <span className="text-xs text-ink-faint tabular-nums">
            Saved per week (W{line.weekNo})
          </span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-semibold text-ink">Capacity utilization</span>
          <span
            className={`tabular-nums font-semibold ${
              line.utilizationPct > 100
                ? 'text-danger-ink'
                : line.utilizationPct >= 85
                ? 'text-warn-ink'
                : 'text-ok-ink'
            }`}
          >
            {line.utilizationPct.toFixed(1)}%
          </span>
        </div>
        <div className="w-full h-2.5 bg-sunken rounded overflow-hidden border border-line">
          <div className={`h-full ${style.bar}`} style={{ width: `${cappedBarWidth}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="bg-sunken p-2.5 rounded-lg border border-line">
          <div className="text-xs text-ink-muted">Balance to build</div>
          <div className="tabular-nums font-semibold text-ink mt-0.5">
            {line.totalBalanceQty.toLocaleString()} pcs
          </div>
          <div className="text-xs text-ink-muted tabular-nums">
            Gross {line.totalGrossTarget.toLocaleString()}
            {line.totalActualProd > 0 ? ` · -${line.totalActualProd.toLocaleString()} 101` : ''}
            {line.totalPriorBacklog > 0
              ? ` (+${line.totalPriorBacklog.toLocaleString()} bklg)`
              : ''}
          </div>
        </div>

        <div className="bg-sunken p-2.5 rounded-lg border border-line">
          <div className="text-xs text-ink-muted flex items-center gap-1">
            <Clock className="w-3 h-3 text-ink-faint" />
            Hours (req / avail)
          </div>
          <div className="tabular-nums font-semibold text-ink mt-0.5">
            {line.totalRequiredHours.toFixed(1)} / {line.availableHours.toFixed(1)}h
          </div>
          <div
            className={`text-xs tabular-nums font-semibold ${
              line.spareHours < 0 ? 'text-danger-ink' : 'text-ok-ink'
            }`}
          >
            {line.spareHours < 0
              ? `${Math.abs(line.spareHours).toFixed(1)}h overload`
              : `+${line.spareHours.toFixed(1)}h spare`}
          </div>
        </div>

        <div className="bg-sunken p-2.5 rounded-lg border border-line">
          <div className="text-xs text-ink-muted">Weekly shifts</div>
          <div className="tabular-nums font-semibold text-ink mt-0.5">
            {line.totalRequiredShifts.toFixed(2)} / {line.availableShifts}
          </div>
          <div className="text-xs text-ink-muted tabular-nums">@ {line.hoursPerShift}h / shift</div>
        </div>

        <div
          className={`p-2.5 rounded-lg border border-line ${
            isOverThree ? 'bg-danger-tint' : 'bg-sunken'
          }`}
        >
          <div className="text-xs text-ink-muted">Shifts / day</div>
          <div
            className={`tabular-nums font-semibold mt-0.5 ${
              isOverThree ? 'text-danger-ink' : 'text-ink'
            }`}
          >
            {line.requiredShiftsPerDay.toFixed(2)} / {line.shiftsPerDay}
          </div>
          <div className="text-xs text-ink-muted">
            {isOverThree ? 'Exceeds daily max' : 'Within daily shifts'}
          </div>
        </div>
      </div>

      {line.materialLostDays > 0 && (
        <Banner tone="danger">
          <div className="space-y-0.5">
            <div>
              <span className="font-semibold">
                {line.materialLostDays} working day{line.materialLostDays !== 1 ? 's' : ''} lost
              </span>{' '}
              due to material shortage ({line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d)
            </div>
            {line.materialBottleneckCode && (
              <div className="text-xs">
                Bottleneck:{' '}
                <span className="font-code font-semibold">{line.materialBottleneckCode}</span>
                {line.materialBottleneckDesc ? ` (${line.materialBottleneckDesc})` : ''}
                {line.materialReadyDate
                  ? ` · Material ready: ${line.materialReadyDate}`
                  : ' · No delivery ETA in week'}
              </div>
            )}
          </div>
        </Banner>
      )}

      {(line.missingHeaderFGs || []).length > 0 && (
        <Banner tone="warn">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              No FG header / line mapping for:{' '}
              <span className="font-code font-semibold">
                {(line.missingHeaderFGs || []).join(', ')}
              </span>
            </span>
          </span>
        </Banner>
      )}

      {line.missingCapacityFGs.length > 0 && (
        <Banner tone="danger">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Missing output/hr master rate for:{' '}
              <span className="font-code font-semibold">
                {line.missingCapacityFGs.join(', ')}
              </span>
            </span>
          </span>
        </Banner>
      )}

      {line.dailySchedule.length > 0 && (
        <div className="grid grid-cols-7 gap-1 pt-1">
          {line.dailySchedule.map((slot) => {
            const slotOver = slot.isWorkingDay && slot.allocatedShifts > slot.availableShifts;
            const isMaterialStarved =
              !slot.isWorkingDay &&
              (!slot.isSunday || line.sundayEnabled) &&
              line.materialLostDays > 0;
            return (
              <div
                key={slot.date}
                className={`p-1.5 rounded text-center border text-xs ${
                  isMaterialStarved || slotOver
                    ? 'bg-danger-tint border-line text-danger-ink font-semibold'
                    : !slot.isWorkingDay
                    ? 'bg-sunken border-line text-ink-faint'
                    : slot.utilizationPct >= 85
                    ? 'bg-brand-tint border-line text-brand-ink font-semibold'
                    : 'bg-brand-tint/40 border-line text-ink'
                }`}
                title={
                  isMaterialStarved
                    ? `${slot.date} (${slot.dayOfWeek}): Lost due to material shortage (${line.materialBottleneckCode || 'RM'})`
                    : `${slot.date} (${slot.dayOfWeek}): ${slot.allocatedHours}h / ${slot.availableHours}h`
                }
              >
                <div className="font-semibold">{slot.dayOfWeek}</div>
                <div className="tabular-nums text-xs opacity-80">{slot.date.slice(8)}</div>
                <div className="tabular-nums mt-0.5">
                  {isMaterialStarved
                    ? 'No RM'
                    : slot.isWorkingDay
                    ? `${slot.allocatedShifts.toFixed(1)}s`
                    : 'Off'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-2 border-t border-line">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onToggleExpand}
          className="w-full justify-between"
        >
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-ink-faint" />
            FG load breakdown ({line.fgItems.length} part{line.fgItems.length !== 1 ? 's' : ''})
          </span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </Button>

        {isExpanded && (
          <div className="mt-2">
            <Table>
              <thead>
                <tr>
                  <Th>FG code</Th>
                  <Th>Description</Th>
                  <Th numeric>Gross</Th>
                  <Th numeric>101 actual</Th>
                  <Th numeric>Balance qty</Th>
                  <Th numeric>Eff output/hr</Th>
                  <Th numeric>Req hrs</Th>
                  <Th numeric>Req shifts</Th>
                  <Th>RM delay</Th>
                </tr>
              </thead>
              <tbody>
                {line.fgItems.map((fg) => (
                  <Tr key={fg.fgCode} status={fg.materialLostDays > 0 ? 'danger' : undefined}>
                    <Td className="font-code font-semibold text-ink">{fg.fgCode}</Td>
                    <Td className="text-ink">{fg.fgDescription}</Td>
                    <Td numeric className="text-ink-muted">
                      {fg.grossTarget.toLocaleString()}
                    </Td>
                    <Td numeric className="text-ok-ink">
                      {fg.actualProd.toLocaleString()}
                    </Td>
                    <Td numeric className="font-semibold text-ink">
                      {fg.balanceQty.toLocaleString()}
                    </Td>
                    <Td numeric>
                      {fg.hasMissingRate ? (
                        <span className="text-danger-ink font-semibold">Missing rate</span>
                      ) : (
                        <span title={`Max ${fg.maxOutputPerHr}/hr @ ${fg.efficiencyPct}%`}>
                          {fg.effectiveOutputPerHr}/hr ({fg.efficiencyPct}%)
                        </span>
                      )}
                    </Td>
                    <Td numeric className="font-semibold text-ink">
                      {fg.requiredHours.toFixed(2)}h
                    </Td>
                    <Td numeric className="text-ink">
                      {fg.requiredShifts.toFixed(2)}
                    </Td>
                    <Td>
                      {fg.materialLostDays > 0 ? (
                        <Badge tone="danger">
                          <span
                            title={fg.bottleneckComponentDesc || fg.bottleneckComponentCode}
                            className="tabular-nums"
                          >
                            -{fg.materialLostDays}d ({fg.bottleneckComponentCode || 'RM'})
                          </span>
                        </Badge>
                      ) : (
                        <Badge tone="ok">OK</Badge>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </Card>
  );
};
