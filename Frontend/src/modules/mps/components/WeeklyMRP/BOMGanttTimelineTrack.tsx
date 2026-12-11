import React from 'react';
import { BarChart3, Lock, X } from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../../../ui';
import { BOMGanttDaySimulation, ExplodedBOMComponentSummary } from '../../types';

interface BOMGanttTimelineTrackProps {
  component: ExplodedBOMComponentSummary;
  isCriticalPathComp: boolean;
  selectedDaySimulation: BOMGanttDaySimulation | null;
  days: BOMGanttDaySimulation[];
  effectiveStockDate?: string;
  onClose: () => void;
}

export const BOMGanttTimelineTrack: React.FC<BOMGanttTimelineTrackProps> = ({
  component,
  isCriticalPathComp,
  selectedDaySimulation,
  days,
  effectiveStockDate,
  onClose
}) => {
  return (
    <div className="p-4 bg-sunken text-ink border-t border-line space-y-3.5">
      <div className="flex items-center justify-between border-b border-line pb-2 text-sm gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <BarChart3 className="w-4 h-4 text-brand shrink-0" />
          <span className="font-semibold text-ink text-sm">
            Timeline track analysis:{' '}
            <span className="font-code">{component.componentCode}</span> (
            {component.componentDescription})
          </span>
          {isCriticalPathComp && <Badge tone="danger">Critical path task</Badge>}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          icon={X}
          onClick={onClose}
          title="Close timeline track"
          aria-label="Close timeline track"
        >
          Close
        </Button>
      </div>

      {selectedDaySimulation && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <Card className="p-3">
              <div className="flex items-center justify-between text-ink-muted text-xs font-medium mb-1 gap-1">
                <span>1. Opening inventory</span>
                {selectedDaySimulation.isEffectiveStockDate ? (
                  <Badge tone="info">MB52 baseline</Badge>
                ) : !selectedDaySimulation.isFrozen ? (
                  <Badge tone="neutral">Carried forward</Badge>
                ) : null}
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className={`text-sm sm:text-base font-semibold tabular-nums ${
                    selectedDaySimulation.isFrozen
                      ? 'text-ink-faint'
                      : selectedDaySimulation.openingStock < 0
                      ? 'text-danger-ink'
                      : 'text-ink'
                  }`}
                >
                  {selectedDaySimulation.isFrozen
                    ? 'Frozen'
                    : `${selectedDaySimulation.openingStock.toLocaleString()} ${component.uom}`}
                </span>
                {!selectedDaySimulation.isFrozen &&
                  selectedDaySimulation.isEffectiveStockDate &&
                  component.inQualityInsp &&
                  component.inQualityInsp > 0 && (
                    <span
                      className="text-xs text-brand-ink tabular-nums"
                      title="Unrestricted stock + In-quality inspection"
                    >
                      (
                      {component.unrestrictedStock?.toLocaleString() ||
                        (component.totalPhysicalStock - component.inQualityInsp).toLocaleString()}{' '}
                      + {component.inQualityInsp.toLocaleString()} QI)
                    </span>
                  )}
              </div>
            </Card>

            <Card className="p-3">
              <span className="text-ink-muted block text-xs font-medium mb-1">
                2. Vendor deliveries
              </span>
              <span
                className={`text-sm sm:text-base font-semibold tabular-nums ${
                  selectedDaySimulation.isFrozen ? 'text-ink-faint' : 'text-ok-ink'
                }`}
              >
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `+${selectedDaySimulation.totalInwardToday.toLocaleString()} ${component.uom}`}
              </span>
            </Card>

            <Card className="p-3">
              <span className="text-ink-muted block text-xs font-medium mb-1">
                3. Production consumption
              </span>
              <span
                className={`text-sm sm:text-base font-semibold tabular-nums ${
                  selectedDaySimulation.isFrozen ? 'text-ink-faint' : 'text-danger-ink'
                }`}
              >
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `-${selectedDaySimulation.dailyReq.toLocaleString()} ${component.uom}`}
              </span>
            </Card>

            <Card className="p-3">
              <span className="text-ink-muted block text-xs font-medium mb-1">
                4. Projected ending balance
              </span>
              <span
                className={`text-sm sm:text-base font-semibold tabular-nums ${
                  selectedDaySimulation.isFrozen
                    ? 'text-ink-faint'
                    : selectedDaySimulation.endingStock < 0
                    ? 'text-danger-ink'
                    : 'text-ok-ink'
                }`}
              >
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `${selectedDaySimulation.endingStock > 0 ? '+' : ''}${selectedDaySimulation.endingStock.toLocaleString()} ${component.uom}`}
              </span>
            </Card>
          </div>

          {effectiveStockDate && days.some((d) => d.isFrozen) && (
            <Banner tone="info">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  New opening stock (
                  {days.find((d) => d.isEffectiveStockDate)?.openingStock.toLocaleString() ||
                    '3,000'}{' '}
                  {component.uom}) is effective from{' '}
                  <span className="font-semibold">
                    {days.find((d) => d.isEffectiveStockDate)?.dayLabel || effectiveStockDate}
                  </span>
                  . All previous calculations are frozen.
                </span>
              </span>
            </Banner>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-sunken text-ink-muted text-center text-xs font-semibold border-b border-line">
              <th className="py-2.5 px-3 text-left w-44">Track metric</th>
              {days.map((d) => (
                <th key={d.date} className="py-2.5 px-2 border-l border-line tabular-nums">
                  {d.dayLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-center">
            <tr>
              <td className="py-2.5 px-3 text-left text-ink bg-sunken font-medium">
                Line status
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-line">
                  <Badge
                    tone={
                      d.isFrozen
                        ? 'neutral'
                        : d.status === 'CRITICAL_STOPPAGE'
                        ? 'danger'
                        : d.isWorkingDay
                        ? 'ok'
                        : 'neutral'
                    }
                  >
                    {d.isFrozen
                      ? 'Frozen'
                      : d.status === 'CRITICAL_STOPPAGE'
                      ? 'Halted'
                      : d.isWorkingDay
                      ? 'Running'
                      : 'Off'}
                  </Badge>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left text-ink bg-sunken font-medium">
                Opening stock
              </td>
              {days.map((d) => (
                <td
                  key={d.date}
                  className={`py-2 px-2 border-l border-line font-semibold text-xs tabular-nums ${
                    d.isFrozen
                      ? 'text-ink-faint'
                      : d.isEffectiveStockDate
                      ? 'text-brand-ink bg-brand-tint'
                      : 'text-ink'
                  }`}
                >
                  {d.isFrozen ? (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-faint font-normal">
                      <Lock className="w-3 h-3" />
                      <span>Frozen</span>
                    </span>
                  ) : (
                    <span>
                      {d.openingStock.toLocaleString()}
                      {d.isEffectiveStockDate && (
                        <span
                          className="ml-1 text-xs text-brand-ink font-normal"
                          title={`MB52 Opening Stock baseline takes effect on ${d.dayLabel}`}
                        >
                          (MB52)
                        </span>
                      )}
                    </span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left text-ink bg-sunken">
                Vendor arrivals
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-line text-ok-ink font-semibold text-xs tabular-nums">
                  {d.isFrozen ? (
                    <span className="text-ink-faint font-normal">Frozen</span>
                  ) : d.totalInwardToday > 0 ? (
                    `+${d.totalInwardToday.toLocaleString()}`
                  ) : (
                    '—'
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left text-ink bg-sunken">
                Daily burn req
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-line text-danger-ink text-xs tabular-nums">
                  {d.isFrozen ? (
                    <span className="text-ink-faint">Frozen</span>
                  ) : d.dailyReq > 0 ? (
                    `-${d.dailyReq.toLocaleString()}`
                  ) : (
                    '—'
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left text-ink bg-sunken font-medium">
                Projected stock
              </td>
              {days.map((d) => (
                <td
                  key={d.date}
                  className={`py-2 px-2 border-l border-line font-semibold text-xs tabular-nums ${
                    d.isFrozen
                      ? 'text-ink-faint'
                      : d.endingStock < 0
                      ? 'text-danger-ink'
                      : 'text-ok-ink'
                  }`}
                >
                  {d.isFrozen ? (
                    <span className="inline-flex items-center gap-1 text-xs text-ink-faint font-normal">
                      <Lock className="w-3 h-3" />
                      <span>Frozen</span>
                    </span>
                  ) : (
                    d.endingStock.toLocaleString()
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
