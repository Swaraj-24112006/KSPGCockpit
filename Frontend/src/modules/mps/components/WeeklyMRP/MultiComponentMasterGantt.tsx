import React, { useState, useMemo } from 'react';
import { Truck, Zap, ChevronDown, Filter } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import {
  ExplodedBOMComponentSummary,
  WeekDefinition,
  VendorDeliverySchedule,
  StockReportItem
} from '../../types';
import { simulateBOMComponentDailyTimeline } from '../../utils/bomGanttEngine';
import { getLineItemMB52UploadDate, normalizeToISODate } from '../../utils/mb52LockEngine';
import { BOMGanttChart } from './BOMGanttChart';

interface MultiComponentMasterGanttProps {
  fgCode: string;
  fgDescription: string;
  fgTotalGrossTarget: number;
  week: WeekDefinition;
  components: ExplodedBOMComponentSummary[];
  deliverySchedules: VendorDeliverySchedule[];
  stockList?: StockReportItem[];
  openingStockDate?: string;
  onUpdateSchedule?: (updatedSchedule: VendorDeliverySchedule) => void;
  defaultHighlightCriticalPath?: boolean;
}

export const MultiComponentMasterGantt: React.FC<MultiComponentMasterGanttProps> = ({
  fgCode,
  fgDescription,
  fgTotalGrossTarget,
  week,
  components,
  deliverySchedules,
  stockList,
  openingStockDate,
  onUpdateSchedule,
  defaultHighlightCriticalPath = true
}) => {
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [highlightCriticalPath, setHighlightCriticalPath] = useState<boolean>(defaultHighlightCriticalPath);
  const [filterCriticalOnly, setFilterCriticalOnly] = useState<boolean>(false);

  const evaluatedComponents = useMemo(() => {
    return components.map((comp) => {
      const compEffectiveDate =
        comp.stockDate ||
        comp.uploadDate ||
        (stockList && stockList.length > 0 ? getLineItemMB52UploadDate(comp.componentCode, stockList, openingStockDate) : openingStockDate);

      const sim = simulateBOMComponentDailyTimeline(
        comp,
        fgCode,
        fgDescription,
        fgTotalGrossTarget,
        week,
        deliverySchedules,
        {
          horizonDays: week.daysCount || 7,
          effectiveStockDate: compEffectiveDate ? normalizeToISODate(compEffectiveDate) : undefined,
          stockList
        }
      );
      const totalRequired = fgTotalGrossTarget * comp.bomQty;
      const expectedDeliveries = comp.totalScheduledInward ?? comp.expectedDeliveriesTotal ?? 0;
      const coveragePercent =
        totalRequired > 0
          ? Math.max(0, Math.min(100, Math.round(((comp.currentStock + expectedDeliveries) / totalRequired) * 100)))
          : 100;

      const isCriticalPath = sim.criticalPath?.isCriticalPath ?? !sim.isFeasible;

      return {
        comp,
        sim,
        coveragePercent,
        isCriticalPath,
        slackDays: sim.criticalPath?.slackDays ?? (sim.isFeasible ? 3 : -1),
        impact: sim.criticalPath?.impactOnFinalDelivery || ''
      };
    });
  }, [components, fgCode, fgDescription, fgTotalGrossTarget, week, deliverySchedules, stockList, openingStockDate]);

  const criticalCount = evaluatedComponents.filter((c) => c.isCriticalPath).length;
  const maxDelayDays = Math.max(0, ...evaluatedComponents.map((c) => c.sim.criticalPath?.delayInFgDays || 0));
  const bottleneckItem = evaluatedComponents.find(
    (c) => (c.sim.criticalPath?.delayInFgDays || 0) === maxDelayDays && maxDelayDays > 0
  );

  const displayList = useMemo(() => {
    if (filterCriticalOnly) {
      return evaluatedComponents.filter((c) => c.isCriticalPath);
    }
    return evaluatedComponents;
  }, [evaluatedComponents, filterCriticalOnly]);

  const daysHeader = evaluatedComponents[0]?.sim.days || [];

  return (
    <Card
      padding="none"
      stripe={highlightCriticalPath && criticalCount > 0 ? 'danger' : undefined}
      className="text-xs"
    >
      {highlightCriticalPath && (
        <div className="bg-sunken text-ink px-3 py-2 border-b border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-danger text-white flex items-center justify-center shrink-0">
              <Zap className="w-3.5 h-3.5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink text-xs">Critical path dependency engine</span>
                <Badge tone={criticalCount > 0 ? 'danger' : 'ok'}>
                  {criticalCount > 0
                    ? `${criticalCount} bottlenecks on critical path`
                    : 'All dependencies on-track'}
                </Badge>
              </div>
              <div className="text-ink-muted text-xs mt-0.5">
                {criticalCount > 0 && bottleneckItem ? (
                  <span>
                    Final FG delivery risk:{' '}
                    <span className="font-semibold text-danger-ink tabular-nums">
                      +{maxDelayDays} day(s) delay
                    </span>{' '}
                    caused by{' '}
                    <span className="text-danger-ink font-semibold">
                      {bottleneckItem.comp.componentDescription}
                    </span>
                    .
                  </span>
                ) : (
                  <span>
                    Continuous assembly covered. No component shortages delay the final FG delivery date.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {criticalCount > 0 && (
              <Button
                type="button"
                variant={filterCriticalOnly ? 'danger' : 'secondary'}
                size="sm"
                icon={Filter}
                onClick={() => setFilterCriticalOnly(!filterCriticalOnly)}
              >
                {filterCriticalOnly ? 'Show all materials' : `Filter critical (${criticalCount})`}
              </Button>
            )}

            <Button
              type="button"
              variant={highlightCriticalPath ? 'primary' : 'secondary'}
              size="sm"
              icon={Zap}
              onClick={() => setHighlightCriticalPath(!highlightCriticalPath)}
            >
              Critical path: {highlightCriticalPath ? 'ON' : 'OFF'}
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[680px]">
          <thead>
            <tr className="bg-sunken text-ink-muted text-xs font-semibold border-b border-line">
              <th className="py-2.5 px-3 w-72 border-r border-line">
                <div className="flex items-center justify-between">
                  <span>BOM component</span>
                  <span className="text-xs font-medium text-ink-muted">Slack / Cov</span>
                </div>
              </th>
              <th colSpan={daysHeader.length} className="py-2.5 px-3 bg-sunken">
                <div className="flex items-center justify-between px-2 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-ink tabular-nums">
                      {week.month || 'AUG 2026'} — Week {week.weekNo} ({week.startDate} to {week.endDate})
                    </span>
                  </div>

                  <div className="flex items-center gap-3 font-normal text-xs">
                    {!highlightCriticalPath && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        icon={Zap}
                        onClick={() => setHighlightCriticalPath(true)}
                        title="Highlight dependencies directly impacting final delivery date"
                      >
                        Highlight critical path
                      </Button>
                    )}

                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-ok inline-block" />
                        <span className="text-ok-ink font-semibold">OK</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-danger inline-block" />
                        <span className="text-danger-ink font-semibold">Deficit</span>
                      </span>
                      {highlightCriticalPath && (
                        <span className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-warn inline-block" />
                          <span className="text-warn-ink font-semibold">Critical arrival</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </th>
            </tr>

            <tr className="bg-surface text-ink text-xs border-b border-line font-medium">
              <th className="py-2 px-3 border-r border-line text-xs">
                <span className="font-code font-semibold">{fgCode}</span>{' '}
                <span className="text-ink-muted font-normal tabular-nums">
                  ({displayList.length} materials)
                </span>
              </th>
              {daysHeader.map((day) => (
                <th
                  key={day.date}
                  className="py-1.5 px-1 text-center border-r border-line min-w-[76px] sm:min-w-[84px]"
                >
                  <div className="font-semibold text-ink text-xs leading-tight tabular-nums">
                    {day.date.split('-')[2] || day.dayLabel.split(' ')[0]}
                  </div>
                  <div className="text-xs text-ink-muted font-medium leading-tight mt-0.5">
                    {day.dayOfWeek}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {displayList.map(({ comp, sim, coveragePercent, isCriticalPath, slackDays, impact }) => {
              const isSelected = selectedCompId === comp.id;

              return (
                <React.Fragment key={comp.id}>
                  <tr
                    onClick={() => setSelectedCompId(isSelected ? null : comp.id)}
                    className={`cursor-pointer transition-colors h-11 ${
                      isSelected
                        ? 'bg-brand-tint/60'
                        : highlightCriticalPath && isCriticalPath
                        ? 'bg-danger-tint/30 hover:bg-danger-tint/50 border-l-4 border-l-danger'
                        : highlightCriticalPath
                        ? 'opacity-90 hover:opacity-100 hover:bg-sunken/60'
                        : 'hover:bg-sunken/60'
                    }`}
                  >
                    <td className="py-2 px-3 border-r border-line align-middle">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate pr-1">
                          <div className="flex items-center gap-1.5">
                            {highlightCriticalPath && isCriticalPath && (
                              <Badge tone="danger">Critical</Badge>
                            )}
                            <span
                              className="font-semibold text-ink text-xs sm:text-sm truncate"
                              title={comp.componentDescription}
                            >
                              {comp.componentDescription}
                            </span>
                          </div>
                          <div className="text-xs text-ink-muted truncate mt-0.5 tabular-nums">
                            <span className="font-code">{comp.componentCode}</span> · {comp.bomQty} {comp.uom}/FG
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          <Badge
                            tone={slackDays < 0 ? 'danger' : slackDays <= 1 ? 'warn' : 'neutral'}
                          >
                            <span title={impact} className="tabular-nums">
                              {slackDays < 0 ? `${slackDays}d` : `+${slackDays}d`}
                            </span>
                          </Badge>

                          <Badge
                            tone={
                              coveragePercent >= 100
                                ? 'ok'
                                : coveragePercent >= 60
                                ? 'warn'
                                : 'danger'
                            }
                          >
                            <span className="tabular-nums">{coveragePercent}%</span>
                          </Badge>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-ink-faint transition-transform ${
                              isSelected ? 'rotate-180 text-brand' : ''
                            }`}
                          />
                        </div>
                      </div>
                    </td>

                    {sim.days.map((day) => {
                      const isCritical = day.status === 'CRITICAL_STOPPAGE';
                      const isWarning = day.status === 'WARNING';
                      const hasInward = day.totalInwardToday > 0;
                      const isCriticalDelivery =
                        highlightCriticalPath && isCriticalPath && hasInward;

                      return (
                        <td
                          key={day.date}
                          className="py-1 px-1 border-r border-line text-center align-middle"
                        >
                          <div
                            className={`w-full h-9 rounded flex items-center justify-center px-1.5 text-xs font-semibold relative ${
                              isCritical
                                ? 'bg-danger text-white'
                                : isWarning
                                ? 'bg-warn text-white'
                                : day.isWorkingDay
                                ? 'bg-ok text-white'
                                : 'bg-sunken text-ink-muted'
                            } ${
                              highlightCriticalPath && isCritical
                                ? 'ring-2 ring-danger'
                                : highlightCriticalPath && isCriticalDelivery
                                ? 'ring-2 ring-warn'
                                : ''
                            }`}
                            title={`${comp.componentCode} on ${day.dayLabel}: ${
                              isCritical
                                ? `Deficit: -${day.deficitToday} ${comp.uom} (Critical path: halts line and delays FG delivery)`
                                : hasInward
                                ? `Arrival: +${day.totalInwardToday} ${comp.uom} (${isCriticalDelivery ? 'Critical path gating task' : 'Safe inward'})`
                                : `Stock: ${day.endingStock} ${comp.uom}`
                            }`}
                          >
                            {hasInward ? (
                              <span className="flex items-center gap-1 truncate tabular-nums text-xs">
                                {isCriticalDelivery && <Zap className="w-2.5 h-2.5 shrink-0" />}
                                <Truck className="w-2.5 h-2.5 shrink-0" />
                                <span>+{day.totalInwardToday}</span>
                              </span>
                            ) : isCritical ? (
                              <div className="flex items-center gap-1">
                                {highlightCriticalPath && <Zap className="w-2.5 h-2.5 shrink-0" />}
                                <span className="text-xs font-semibold">Stop</span>
                              </div>
                            ) : day.isWorkingDay ? (
                              <span className="text-xs font-semibold">OK</span>
                            ) : (
                              <span className="text-xs font-medium text-ink-muted">Off</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {isSelected && (
                    <tr className="bg-sunken">
                      <td colSpan={daysHeader.length + 1} className="p-2.5">
                        <BOMGanttChart
                          component={comp}
                          fgCode={fgCode}
                          fgDescription={fgDescription}
                          fgTotalGrossTarget={fgTotalGrossTarget}
                          week={week}
                          deliverySchedules={deliverySchedules}
                          stockList={stockList}
                          openingStockDate={openingStockDate}
                          onUpdateSchedule={onUpdateSchedule}
                          defaultHighlightCriticalPath={highlightCriticalPath}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
