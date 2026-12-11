import React, { useState, useMemo } from 'react';
import {
  Truck,
  Zap,
  ChevronDown,
  Lock
} from 'lucide-react';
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
    <div
      className={`bg-white border rounded-md shadow-2xs overflow-hidden text-xs font-sans transition-all ${
        highlightCriticalPath && isCriticalPathComp
          ? 'border-rose-300 ring-1 ring-rose-400/50'
          : 'border-slate-200'
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[640px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
              <th className="py-2.5 px-3 w-72 border-r border-slate-200">
                <div className="flex items-center justify-between">
                  <span>Component / Resource</span>
                  <span className="text-xs font-semibold text-slate-500">Coverage</span>
                </div>
              </th>
              <th colSpan={days.length} className="py-2.5 px-3 bg-slate-100/90">
                <div className="flex items-center justify-between px-1 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold">{week.month || 'AUG 2026'} — WEEK {week.weekNo}</span>
                    {highlightCriticalPath && isCriticalPathComp && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600 text-white text-xs font-black tracking-wide shadow-2xs animate-pulse">
                        <Zap className="w-3 h-3 fill-current" />
                        <span>CRITICAL PATH</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-normal normal-case text-xs">
                    <button
                      type="button"
                      onClick={() => setHighlightCriticalPath(!highlightCriticalPath)}
                      className={`px-2.5 py-1 rounded font-bold cursor-pointer inline-flex items-center gap-1.5 text-xs transition-all ${
                        highlightCriticalPath
                          ? 'bg-rose-600 text-white shadow-2xs ring-1 ring-rose-400'
                          : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-200'
                      }`}
                      title="Toggle highlighting of Critical Path dependencies that impact final FG delivery date"
                    >
                      <Zap className={`w-3.5 h-3.5 ${highlightCriticalPath ? 'fill-current text-amber-300' : 'text-slate-500'}`} />
                      <span>{highlightCriticalPath ? 'Critical Path Highlight: ON' : 'Highlight Critical Path'}</span>
                    </button>

                    <div className="hidden sm:flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" />
                        <span className="text-emerald-900 font-semibold">Green (OK)</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-rose-600 inline-block" />
                        <span className="text-rose-900 font-semibold">Red (Stockout)</span>
                      </span>
                    </div>
                  </div>
                </div>
              </th>
            </tr>

            <tr className="bg-slate-50 text-slate-700 text-xs border-b border-slate-200 font-semibold">
              <th className="py-2 px-3 border-r border-slate-200 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{component.componentCode}</span>
                  {criticalPath && (
                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                        criticalPath.slackDays < 0
                          ? 'bg-rose-100 text-rose-800'
                          : criticalPath.slackDays <= 1
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                      title={criticalPath.impactOnFinalDelivery}
                    >
                      Slack: {criticalPath.slackDays}d
                    </span>
                  )}
                </div>
              </th>
              {days.map((day) => {
                const isSelected = selectedDate === day.date && showTimelineTrack;
                const isDayOnCriticalPath = highlightCriticalPath && (day.isStockout || (isCriticalPathComp && day.totalInwardToday > 0));

                return (
                  <th
                    key={day.date}
                    onClick={() => handleDateClick(day.date)}
                    className={`py-1.5 px-1 text-center border-r border-slate-200 cursor-pointer transition-colors hover:bg-indigo-50 min-w-[76px] sm:min-w-[84px] ${
                      isSelected
                        ? 'bg-indigo-100 text-indigo-900 font-bold'
                        : isDayOnCriticalPath
                        ? 'bg-rose-50/70 text-rose-950 font-bold'
                        : ''
                    }`}
                    title={`Click to inspect ${day.dayLabel} timeline track`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {isDayOnCriticalPath && (
                        <Zap className="w-2.5 h-2.5 text-rose-600 fill-current shrink-0" />
                      )}
                      <span className="font-bold text-slate-800 text-xs leading-tight">
                        {day.date.split('-')[2] || day.dayLabel.split(' ')[0]}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-medium uppercase leading-tight mt-0.5">
                      {day.dayOfWeek}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            <tr
              className={`border-b border-slate-200 transition-colors h-11 ${
                highlightCriticalPath && isCriticalPathComp
                  ? 'bg-rose-50/30 hover:bg-rose-50/60'
                  : 'hover:bg-slate-50/60'
              }`}
            >
              <td className="py-2 px-3 border-r border-slate-200 align-middle">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate pr-1">
                    <div className="flex items-center gap-1.5">
                      {highlightCriticalPath && isCriticalPathComp && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-xs font-black uppercase tracking-tight shrink-0">
                          CRITICAL
                        </span>
                      )}
                      <span className="font-semibold text-slate-900 text-xs sm:text-sm truncate" title={component.componentDescription}>
                        {component.componentDescription}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {component.vendorName} • {component.bomQty} {component.uom}/FG
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                        coveragePercent >= 100
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : coveragePercent >= 60
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {coveragePercent}%
                    </span>

                    <button
                      type="button"
                      onClick={() => setShowTimelineTrack(!showTimelineTrack)}
                      className={`p-1.5 rounded cursor-pointer transition-colors ${
                        showTimelineTrack
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                      title={showTimelineTrack ? 'Hide detailed timeline track' : 'Click to show timeline track'}
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTimelineTrack ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>
              </td>

              {days.map((day) => {
                const isCritical = day.status === 'CRITICAL_STOPPAGE';
                const isWarning = day.status === 'WARNING';
                const isSelected = selectedDate === day.date && showTimelineTrack;
                const hasInward = day.totalInwardToday > 0;
                const isCriticalDelivery = highlightCriticalPath && isCriticalPathComp && hasInward;

                return (
                  <td
                    key={day.date}
                    onClick={() => handleDateClick(day.date)}
                    className={`py-1 px-1 border-r border-slate-200 text-center align-middle cursor-pointer relative ${
                      isSelected ? 'bg-indigo-50/60' : ''
                    }`}
                  >
                    <div
                      className={`w-full h-8.5 sm:h-9 rounded flex items-center justify-center px-1.5 text-xs font-bold transition-all shadow-xs relative ${
                        day.isFrozen
                          ? 'bg-slate-700/80 hover:bg-slate-700 text-slate-200 border border-slate-600'
                          : isCritical
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : isWarning
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : day.isWorkingDay
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-300 text-slate-700'
                      } ${
                        isSelected
                          ? 'ring-2 ring-indigo-500 ring-offset-1 z-10'
                          : highlightCriticalPath && isCritical
                          ? 'ring-2 ring-rose-500 ring-offset-1 ring-dashed animate-pulse'
                          : highlightCriticalPath && isCriticalDelivery
                          ? 'ring-2 ring-amber-400 ring-offset-1'
                          : ''
                      }`}
                      title={`${day.dayLabel}: ${
                        day.isFrozen
                          ? `Historical Pre-Upload: Calculation frozen prior to MB52 upload baseline (${effectiveStockDate || 'baseline'})`
                          : isCritical
                          ? `Critical Path Bottleneck: -${day.deficitToday} ${component.uom} deficit (Delays FG Delivery)`
                          : hasInward
                          ? `Vendor Delivery: +${day.totalInwardToday.toLocaleString()} ${component.uom} (${isCriticalDelivery ? 'Gating Task on Critical Path' : 'Safe Inward'})`
                          : `Projected Stock: ${day.endingStock} ${component.uom}`
                      } (Click to open timeline track)`}
                    >
                      {day.isFrozen ? (
                        <div className="flex items-center gap-1 text-xs text-slate-200">
                          <Lock className="w-3 h-3 text-slate-300" />
                          <span>FROZEN</span>
                        </div>
                      ) : hasInward ? (
                        <div className="flex items-center gap-1 truncate text-xs font-mono">
                          {isCriticalDelivery && (
                            <Zap className="w-3 h-3 text-amber-300 fill-current shrink-0" />
                          )}
                          <Truck className="w-3 h-3 shrink-0" />
                          <span>+{day.totalInwardToday.toLocaleString()}</span>
                        </div>
                      ) : isCritical ? (
                        <div className="flex items-center gap-1">
                          {highlightCriticalPath && <Zap className="w-2.5 h-2.5 fill-current shrink-0" />}
                          <span className="text-xs uppercase font-black tracking-wide">STOP</span>
                        </div>
                      ) : day.isWorkingDay ? (
                        <span className="text-xs font-semibold opacity-95">
                          {day.isEffectiveStockDate ? 'OK ★' : 'OK'}
                        </span>
                      ) : (
                        <span className="text-xs opacity-75 font-semibold">OFF</span>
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
    </div>
  );
};
