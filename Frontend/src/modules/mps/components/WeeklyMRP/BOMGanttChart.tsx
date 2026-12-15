import React, { useState, useMemo } from 'react';
import {
  Truck,
  Zap,
  ChevronDown,
  Lock
} from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import {
  ExplodedBOMComponentSummary,
  WeekDefinition,
  VendorDeliverySchedule,
  BOMGanttTimelineResult,
  StockReportItem
} from '../../types';
import { simulateBOMComponentDailyTimeline } from '../../utils/bomGanttEngine';
import { getLineItemMB52UploadDate, normalizeToISODate } from '../../utils/mb52LockEngine';
import { todayISO } from '../../utils/dateContext';
import { BOMGanttSimulatorBar } from './BOMGanttSimulatorBar';
import { BOMGanttTimelineTrack } from './BOMGanttTimelineTrack';

export { MultiComponentMasterGantt } from './MultiComponentMasterGantt';

interface BOMGanttChartProps {
  component: ExplodedBOMComponentSummary;
  fgCode: string;
  fgDescription: string;
  fgTotalGrossTarget: number;
  week: WeekDefinition;
  deliverySchedules: VendorDeliverySchedule[];
  stockList?: StockReportItem[];
  openingStockDate?: string;
  onUpdateSchedule?: (updatedSchedule: VendorDeliverySchedule) => void;
  onOpenDeliveryModal?: (comp: ExplodedBOMComponentSummary, existingSched?: VendorDeliverySchedule) => void;
  onOpenDiscussModal?: (comp: ExplodedBOMComponentSummary) => void;
  compact?: boolean;
  defaultHighlightCriticalPath?: boolean;
}

export const BOMGanttChart: React.FC<BOMGanttChartProps> = ({
  component,
  fgCode,
  fgDescription,
  fgTotalGrossTarget,
  week,
  deliverySchedules,
  stockList,
  openingStockDate,
  onUpdateSchedule,
  defaultHighlightCriticalPath = true
}) => {
  const [horizonDays] = useState<number>(week.daysCount || 7);
  const [showTimelineTrack, setShowTimelineTrack] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [highlightCriticalPath, setHighlightCriticalPath] = useState<boolean>(defaultHighlightCriticalPath);

  const effectiveStockDate = useMemo(() => {
    if (component.stockDate) return normalizeToISODate(component.stockDate);
    if (component.uploadDate) return normalizeToISODate(component.uploadDate);
    if (stockList && stockList.length > 0) {
      return getLineItemMB52UploadDate(component.componentCode, stockList, openingStockDate, week);
    }
    return normalizeToISODate(openingStockDate) || week.startDate;
  }, [component, stockList, openingStockDate, week]);

  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const primarySched = component.deliverySchedules[0] || deliverySchedules.find(s => s.componentCode === component.componentCode);

  const [simulatedDate, setSimulatedDate] = useState<string>(
    primarySched ? primarySched.expectedDeliveryDate : (week.startDate || todayISO())
  );
  const [simulatedQty, setSimulatedQty] = useState<number>(
    primarySched ? primarySched.promisedQty : Math.max(500, Math.abs(component.stockDeficit) || 1000)
  );

  const effectiveDeliveries = useMemo(() => {
    if (!isSimulating) {
      return deliverySchedules;
    }
    const otherSchedules = deliverySchedules.filter(
      (s) => s.componentCode !== component.componentCode || (primarySched && s.id !== primarySched.id)
    );
    const simulatedSchedule: VendorDeliverySchedule = {
      id: primarySched ? primarySched.id : 'sim-sched-01',
      poNumber: primarySched ? primarySched.poNumber : 'SIM-PO-EXPEDITE',
      componentCode: component.componentCode,
      vendorCode: component.vendorCode,
      vendorName: component.vendorName,
      buyerName: component.buyerName,
      expectedDeliveryDate: simulatedDate,
      weekId: week.id,
      promisedQty: simulatedQty,
      deliveryStatus: 'CONFIRMED_ON_TRACK',
      notes: 'Simulated Expedited Delivery Date for Production Run'
    };
    return [...otherSchedules, simulatedSchedule];
  }, [isSimulating, deliverySchedules, component, primarySched, simulatedDate, simulatedQty, week.id]);

  const timelineResult: BOMGanttTimelineResult = useMemo(() => {
    return simulateBOMComponentDailyTimeline(
      component,
      fgCode,
      fgDescription,
      fgTotalGrossTarget,
      week,
      effectiveDeliveries,
      {
        horizonDays,
        effectiveStockDate,
        stockList
      }
    );
  }, [component, fgCode, fgDescription, fgTotalGrossTarget, week, effectiveDeliveries, horizonDays, effectiveStockDate, stockList]);

  const { days, isFeasible, firstStockoutDate, criticalPath } = timelineResult;
  const isCriticalPathComp = criticalPath?.isCriticalPath ?? !isFeasible;

  const totalRequired = fgTotalGrossTarget * component.bomQty;
  const expectedDeliveries = component.totalScheduledInward ?? component.expectedDeliveriesTotal ?? 0;
  const coveragePercent = totalRequired > 0
    ? Math.max(0, Math.min(100, Math.round(((component.currentStock + expectedDeliveries) / totalRequired) * 100)))
    : 100;

  const handleDateClick = (dateStr: string) => {
    setSelectedDate(dateStr);
    setShowTimelineTrack(true);
  };

  const handleApplySimulatedSchedule = () => {
    if (!onUpdateSchedule || !primarySched) return;
    const updated: VendorDeliverySchedule = {
      ...primarySched,
      expectedDeliveryDate: simulatedDate,
      promisedQty: simulatedQty,
      notes: `Expedited arrival adjusted to meet per-day production requirement on ${simulatedDate}`
    };
    onUpdateSchedule(updated);
    setIsSimulating(false);
  };

  const selectedDaySimulation = useMemo(() => {
    if (!selectedDate) {
      const effectiveDay =
        days.find((d) => d.date === todayISO() && !d.isFrozen) ||
        days.find((d) => d.isEffectiveStockDate) ||
        days.find((d) => !d.isFrozen) ||
        days[0];
      return effectiveDay || null;
    }
    return days.find((d) => d.date === selectedDate) || days[0] || null;
  }, [days, selectedDate]);

  return (
    <Card
      padding="none"
      stripe={highlightCriticalPath && isCriticalPathComp ? 'danger' : undefined}
      className="text-xs"
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[640px]">
          <thead>
            <tr className="bg-sunken text-ink-muted text-xs font-semibold border-b border-line">
              <th className="py-2.5 px-3 w-72 border-r border-line">
                <div className="flex items-center justify-between">
                  <span>Component / Resource</span>
                  <span className="text-xs font-medium text-ink-muted">Coverage</span>
                </div>
              </th>
              <th colSpan={days.length} className="py-2.5 px-3 bg-sunken">
                <div className="flex items-center justify-between px-1 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-ink">
                      {week.month || 'AUG 2026'} — Week {week.weekNo}
                    </span>
                    {highlightCriticalPath && isCriticalPathComp && (
                      <Badge tone="danger">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          <span>Critical path</span>
                        </span>
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-normal text-xs">
                    <Button
                      type="button"
                      variant={highlightCriticalPath ? 'danger' : 'secondary'}
                      size="sm"
                      icon={Zap}
                      onClick={() => setHighlightCriticalPath(!highlightCriticalPath)}
                      title="Toggle highlighting of critical path dependencies that impact final FG delivery date"
                    >
                      {highlightCriticalPath ? 'Critical path highlight: ON' : 'Highlight critical path'}
                    </Button>

                    <div className="hidden sm:flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-ok inline-block" />
                        <span className="text-ok-ink font-semibold">OK</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-danger inline-block" />
                        <span className="text-danger-ink font-semibold">Stockout</span>
                      </span>
                    </div>
                  </div>
                </div>
              </th>
            </tr>

            <tr className="bg-surface text-ink text-xs border-b border-line font-medium">
              <th className="py-2 px-3 border-r border-line text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-code font-semibold text-ink">{component.componentCode}</span>
                  {criticalPath && (
                    <Badge
                      tone={
                        criticalPath.slackDays < 0
                          ? 'danger'
                          : criticalPath.slackDays <= 1
                          ? 'warn'
                          : 'ok'
                      }
                    >
                      <span title={criticalPath.impactOnFinalDelivery} className="tabular-nums">
                        Slack: {criticalPath.slackDays}d
                      </span>
                    </Badge>
                  )}
                </div>
              </th>
              {days.map((day) => {
                const isSelected = selectedDate === day.date && showTimelineTrack;
                const isDayOnCriticalPath =
                  highlightCriticalPath &&
                  (day.isStockout || (isCriticalPathComp && day.totalInwardToday > 0));

                return (
                  <th
                    key={day.date}
                    onClick={() => handleDateClick(day.date)}
                    className={`py-1.5 px-1 text-center border-r border-line cursor-pointer transition-colors hover:bg-brand-tint min-w-[76px] sm:min-w-[84px] ${
                      isSelected
                        ? 'bg-brand-tint text-brand-ink font-semibold'
                        : isDayOnCriticalPath
                        ? 'bg-danger-tint text-danger-ink font-semibold'
                        : ''
                    }`}
                    title={`Click to inspect ${day.dayLabel} timeline track`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {isDayOnCriticalPath && (
                        <Zap className="w-2.5 h-2.5 text-danger-ink shrink-0" />
                      )}
                      <span className="font-semibold text-ink text-xs leading-tight tabular-nums">
                        {day.date.split('-')[2] || day.dayLabel.split(' ')[0]}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted font-medium leading-tight mt-0.5">
                      {day.dayOfWeek}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            <tr
              className={`border-b border-line transition-colors h-11 ${
                highlightCriticalPath && isCriticalPathComp
                  ? 'bg-danger-tint/30 hover:bg-danger-tint/50'
                  : 'hover:bg-sunken/60'
              }`}
            >
              <td className="py-2 px-3 border-r border-line align-middle">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate pr-1">
                    <div className="flex items-center gap-1.5">
                      {highlightCriticalPath && isCriticalPathComp && (
                        <Badge tone="danger">Critical</Badge>
                      )}
                      <span
                        className="font-semibold text-ink text-xs sm:text-sm truncate"
                        title={component.componentDescription}
                      >
                        {component.componentDescription}
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted truncate mt-0.5 tabular-nums">
                      {component.vendorName} · {component.bomQty} {component.uom}/FG
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5">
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

                    <Button
                      type="button"
                      variant={showTimelineTrack ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setShowTimelineTrack(!showTimelineTrack)}
                      title={
                        showTimelineTrack
                          ? 'Hide detailed timeline track'
                          : 'Click to show timeline track'
                      }
                      aria-label="Toggle timeline track"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showTimelineTrack ? 'rotate-180' : ''
                        }`}
                      />
                    </Button>
                  </div>
                </div>
              </td>

              {days.map((day) => {
                const isCritical = day.status === 'CRITICAL_STOPPAGE';
                const isWarning = day.status === 'WARNING';
                const isSelected = selectedDate === day.date && showTimelineTrack;
                const hasInward = day.totalInwardToday > 0;
                const isCriticalDelivery =
                  highlightCriticalPath && isCriticalPathComp && hasInward;

                return (
                  <td
                    key={day.date}
                    onClick={() => handleDateClick(day.date)}
                    className={`py-1 px-1 border-r border-line text-center align-middle cursor-pointer relative ${
                      isSelected ? 'bg-brand-tint/50' : ''
                    }`}
                  >
                    <div
                      className={`w-full h-9 rounded flex items-center justify-center px-1.5 text-xs font-semibold relative ${
                        day.isFrozen
                          ? 'bg-sunken text-ink-muted border border-line'
                          : isCritical
                          ? 'bg-danger text-white'
                          : isWarning
                          ? 'bg-warn text-white'
                          : day.isWorkingDay
                          ? 'bg-ok text-white'
                          : 'bg-sunken text-ink-muted'
                      } ${
                        isSelected
                          ? 'ring-2 ring-brand z-10'
                          : highlightCriticalPath && isCritical
                          ? 'ring-2 ring-danger'
                          : highlightCriticalPath && isCriticalDelivery
                          ? 'ring-2 ring-warn'
                          : ''
                      }`}
                      title={`${day.dayLabel}: ${
                        day.isFrozen
                          ? `Historical pre-upload: calculation frozen prior to MB52 upload baseline (${effectiveStockDate || 'baseline'})`
                          : isCritical
                          ? `Critical path bottleneck: -${day.deficitToday} ${component.uom} deficit (delays FG delivery)`
                          : hasInward
                          ? `Vendor delivery: +${day.totalInwardToday.toLocaleString()} ${component.uom} (${isCriticalDelivery ? 'Gating task on critical path' : 'Safe inward'})`
                          : `Projected stock: ${day.endingStock} ${component.uom}`
                      } (Click to open timeline track)`}
                    >
                      {day.isFrozen ? (
                        <div className="flex items-center gap-1 text-xs text-ink-muted">
                          <Lock className="w-3 h-3" />
                          <span>Frozen</span>
                        </div>
                      ) : hasInward ? (
                        <div className="flex items-center gap-1 truncate text-xs tabular-nums">
                          {isCriticalDelivery && <Zap className="w-3 h-3 shrink-0" />}
                          <Truck className="w-3 h-3 shrink-0" />
                          <span>+{day.totalInwardToday.toLocaleString()}</span>
                        </div>
                      ) : isCritical ? (
                        <div className="flex items-center gap-1">
                          {highlightCriticalPath && <Zap className="w-2.5 h-2.5 shrink-0" />}
                          <span className="text-xs font-semibold">Stop</span>
                        </div>
                      ) : day.isWorkingDay ? (
                        <span className="text-xs font-semibold">
                          {day.isEffectiveStockDate ? 'OK (MB52)' : 'OK'}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-ink-muted">Off</span>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <BOMGanttSimulatorBar
        component={component}
        week={week}
        highlightCriticalPath={highlightCriticalPath}
        isCriticalPathComp={isCriticalPathComp}
        criticalPath={criticalPath}
        isFeasible={isFeasible}
        firstStockoutDate={firstStockoutDate}
        isSimulating={isSimulating}
        setIsSimulating={setIsSimulating}
        showTimelineTrack={showTimelineTrack}
        setShowTimelineTrack={setShowTimelineTrack}
        simulatedDate={simulatedDate}
        setSimulatedDate={setSimulatedDate}
        simulatedQty={simulatedQty}
        setSimulatedQty={setSimulatedQty}
        primarySched={primarySched}
        onUpdateSchedule={onUpdateSchedule}
        onApplySimulatedSchedule={handleApplySimulatedSchedule}
      />

      {showTimelineTrack && (
        <BOMGanttTimelineTrack
          component={component}
          isCriticalPathComp={isCriticalPathComp}
          selectedDaySimulation={selectedDaySimulation}
          days={days}
          effectiveStockDate={effectiveStockDate}
          onClose={() => setShowTimelineTrack(false)}
        />
      )}
    </Card>
  );
};
