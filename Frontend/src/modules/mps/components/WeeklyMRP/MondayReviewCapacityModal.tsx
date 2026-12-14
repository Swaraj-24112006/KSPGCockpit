import React from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Sun } from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  Dialog,
  EmptyState,
  Stat,
  Table,
  Td,
  Th,
  Tr
} from '../../../../ui';
import { LineCapacitySummary, LineCapacityWeekResult, WeekDefinition } from '../../types';
import { formatMiniFactoryLabel } from '../../utils/lineCapacityEngine';

interface MondayReviewCapacityModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedWeek: WeekDefinition;
  selectedMonth: string;
  selectedMiniFactory: string;
  capacityResult?: LineCapacityWeekResult;
  filteredCapacityLines: LineCapacitySummary[];
  overThreeShiftsCount: number;
  materialDelayedLinesCount: number;
  canManageLineCapacity: boolean;
  togglingLine: string | null;
  onToggleSunday?: (lineName: string, enabled: boolean) => Promise<void>;
  onNavigateToCapacityHeatmap?: () => void;
  capacityModalExpandedLine: Record<string, boolean>;
  setCapacityModalExpandedLine: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

export const MondayReviewCapacityModal: React.FC<MondayReviewCapacityModalProps> = ({
  isOpen,
  onClose,
  selectedWeek,
  selectedMonth,
  selectedMiniFactory,
  capacityResult,
  filteredCapacityLines,
  overThreeShiftsCount,
  materialDelayedLinesCount,
  canManageLineCapacity,
  togglingLine,
  onToggleSunday,
  onNavigateToCapacityHeatmap,
  capacityModalExpandedLine,
  setCapacityModalExpandedLine
}) => {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="lg"
      title={`Line capacity and material readiness — ${selectedWeek.weekLabel} (${selectedMonth})`}
      footer={
        <div className="flex items-center justify-end gap-2">
          {onNavigateToCapacityHeatmap && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              icon={ExternalLink}
              onClick={() => {
                onClose();
                onNavigateToCapacityHeatmap();
              }}
            >
              Open full heatmap
            </Button>
          )}
          <Button type="button" variant="primary" size="md" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-ink-muted">
          Load uses cockpit balance qty (plan + prior backlog − 101 actuals) and deducts working days lost to late RM deliveries.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <Stat
            label={`Scope (${
              selectedMiniFactory === 'ALL'
                ? 'All mini-factories'
                : formatMiniFactoryLabel(selectedMiniFactory)
            })`}
            value={`${filteredCapacityLines.length} line${
              filteredCapacityLines.length !== 1 ? 's' : ''
            }`}
          />
          <Stat
            label="Balance qty / gross"
            value={filteredCapacityLines
              .reduce((s, l) => s + l.totalBalanceQty, 0)
              .toLocaleString()}
            hint={`/ ${filteredCapacityLines
              .reduce((s, l) => s + l.totalGrossTarget, 0)
              .toLocaleString()} pcs`}
          />
          <Stat
            label="Over 3 shifts/day"
            value={`${
              filteredCapacityLines.filter((l) => l.requiredShiftsPerDay > l.shiftsPerDay).length
            } line(s)`}
            tone={overThreeShiftsCount > 0 ? 'danger' : 'ok'}
          />
          <Stat
            label="Material-delayed lines"
            value={`${materialDelayedLinesCount} line(s)`}
            tone={materialDelayedLinesCount > 0 ? 'warn' : 'neutral'}
          />
        </div>

        {capacityResult?.capacityMasterCount === 0 && (
          <Banner tone="warn" title="No line capacity master uploaded yet">
            Upload FG output/hr rates in Line Capacity Master to calculate required shifts.
          </Banner>
        )}

        {capacityResult?.hasDefinedWeeks === false && (
          <Banner tone="info" title={`No calendar weeks defined for ${selectedMonth}`}>
            Using a 7-day fallback window; define weeks in Monthly Calendar before toggling Sunday shifts.
          </Banner>
        )}

        <div className="space-y-2.5">
          {filteredCapacityLines.length === 0 ? (
            <EmptyState
              title="No line capacity records found"
              body="No line capacity records matched the current filter. Configure FG rates in Line Capacity Master."
            />
          ) : (
            filteredCapacityLines.map((line) => {
              const isOverThree = line.requiredShiftsPerDay > line.shiftsPerDay;
              const isExpanded = !!capacityModalExpandedLine[line.line];
              const isToggling = togglingLine === line.line;
              const stripe =
                line.criticality === 'CRITICAL'
                  ? 'danger'
                  : line.criticality === 'MEDIUM'
                  ? 'warn'
                  : undefined;

              return (
                <Card key={line.line} stripe={stripe} className="p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-ink text-sm">{line.line}</span>
                        <Badge tone="neutral">{formatMiniFactoryLabel(line.miniFactory)}</Badge>
                        <Badge
                          tone={
                            line.criticality === 'CRITICAL'
                              ? 'danger'
                              : line.criticality === 'MEDIUM'
                              ? 'warn'
                              : 'ok'
                          }
                        >
                          <span className="tabular-nums">
                            {line.criticality.charAt(0) +
                              line.criticality.slice(1).toLowerCase()}{' '}
                            ({line.utilizationPct.toFixed(0)}%)
                          </span>
                        </Badge>
                        {isOverThree && (
                          <Badge tone="danger">
                            <span className="tabular-nums">
                              {line.requiredShiftsPerDay.toFixed(2)} / {line.shiftsPerDay} shifts/day
                            </span>
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-ink-muted flex flex-wrap items-center gap-3 tabular-nums">
                        <span>
                          Working days:{' '}
                          <span
                            className={`font-semibold ${
                              line.materialLostDays > 0 ? 'text-danger-ink' : 'text-ink'
                            }`}
                          >
                            {line.materialLostDays > 0
                              ? `${line.scheduledWorkingDaysCount}d → ${line.workingDaysCount}d (-${line.materialLostDays}d RM)`
                              : `${line.workingDaysCount}d`}
                          </span>
                        </span>
                        <span>
                          Hours:{' '}
                          <span className="font-semibold text-ink">
                            {line.totalRequiredHours.toFixed(1)} / {line.availableHours.toFixed(1)}h
                          </span>
                        </span>
                        <span>
                          Balance:{' '}
                          <span className="font-semibold text-ink">
                            {line.totalBalanceQty.toLocaleString()} pcs
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {onToggleSunday && (
                        <Button
                          type="button"
                          variant={line.sundayEnabled ? 'primary' : 'secondary'}
                          size="sm"
                          icon={Sun}
                          loading={isToggling}
                          disabled={
                            !canManageLineCapacity ||
                            isToggling ||
                            capacityResult?.hasDefinedWeeks === false ||
                            line.line === 'Unassigned'
                          }
                          onClick={() => onToggleSunday(line.line, !line.sundayEnabled)}
                          title={
                            capacityResult?.hasDefinedWeeks === false
                              ? 'Define calendar weeks for this month before toggling Sunday operation'
                              : line.line === 'Unassigned'
                              ? 'Assign an FG header and line before toggling Sunday operation'
                              : canManageLineCapacity
                              ? `Toggle Sunday shift for ${line.line} (${line.weekLabel})`
                              : 'Production role required to toggle Sunday operation'
                          }
                        >
                          Sun: {line.sundayEnabled ? 'ON' : 'OFF'}
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setCapacityModalExpandedLine((prev) => ({
                            ...prev,
                            [line.line]: !prev[line.line]
                          }))
                        }
                      >
                        <span className="tabular-nums">FGs ({line.fgItems.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {line.materialLostDays > 0 && line.materialBottleneckCode && (
                    <Banner tone="danger">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span>
                          <span className="font-semibold">Material shortage delay:</span> bottleneck
                          component{' '}
                          <span className="font-code font-semibold">
                            {line.materialBottleneckCode}
                          </span>
                          {line.materialBottleneckDesc ? ` (${line.materialBottleneckDesc})` : ''}{' '}
                          reduces capacity by{' '}
                          <span className="font-semibold">
                            {line.materialLostDays} working day(s)
                          </span>
                          .
                        </span>
                        <span className="tabular-nums text-xs font-semibold">
                          {line.materialReadyDate
                            ? `Ready: ${line.materialReadyDate}`
                            : 'No ETA within week'}
                        </span>
                      </div>
                    </Banner>
                  )}

                  {isExpanded && (
                    <Table>
                      <thead>
                        <tr>
                          <Th>FG code</Th>
                          <Th>Description</Th>
                          <Th numeric>Balance qty</Th>
                          <Th numeric>101 actual</Th>
                          <Th numeric>Eff/hr</Th>
                          <Th numeric>Req hrs</Th>
                          <Th>Bottleneck / delay</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {line.fgItems.map((fg) => (
                          <Tr key={fg.fgCode} status={fg.materialLostDays > 0 ? 'danger' : undefined}>
                            <Td className="font-code font-semibold text-ink">{fg.fgCode}</Td>
                            <Td className="text-ink">{fg.fgDescription}</Td>
                            <Td numeric className="font-semibold text-ink">
                              {fg.balanceQty.toLocaleString()}
                            </Td>
                            <Td numeric className="text-ok-ink">
                              {fg.actualProd.toLocaleString()}
                            </Td>
                            <Td numeric>
                              {fg.hasMissingRate ? (
                                <span className="text-danger-ink font-semibold">Missing</span>
                              ) : (
                                `${fg.effectiveOutputPerHr}/h`
                              )}
                            </Td>
                            <Td numeric className="font-semibold">
                              {fg.requiredHours.toFixed(1)}h
                            </Td>
                            <Td>
                              {fg.materialLostDays > 0 ? (
                                <Badge tone="danger">
                                  <span className="tabular-nums">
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
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>
    </Dialog>
  );
};
