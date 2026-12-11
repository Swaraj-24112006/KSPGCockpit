import React, { useState, useMemo } from 'react';
import { Truck, Zap, ChevronDown, Filter } from 'lucide-react';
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
    <div
      className={`bg-white border rounded-md shadow-2xs overflow-hidden text-xs font-sans transition-all ${
        highlightCriticalPath && criticalCount > 0
          ? 'border-rose-300 ring-1 ring-rose-400/40'
          : 'border-slate-200'
      }`}
    >
      {highlightCriticalPath && (
        <div className="bg-slate-900 text-white px-3 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-rose-600 text-white flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 fill-current" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-[12px]">Critical Path Dependency Engine</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                    criticalCount > 0 ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-600 text-white'
                  }`}
                >
                  {criticalCount > 0 ? `${criticalCount} Bottlenecks on Critical Path` : 'All Dependencies On-Track'}
                </span>
              </div>
              <div className="text-slate-300 text-xs">
                {criticalCount > 0 && bottleneckItem ? (
                  <span>
                    🚨 Final FG Delivery Risk: <strong>+{maxDelayDays} Day(s) Delay</strong> caused by{' '}
                    <span className="text-rose-300 font-bold">{bottleneckItem.comp.componentDescription}</span>.
                  </span>
                ) : (
                  <span>
                    ✅ Continuous assembly guaranteed. No component shortages delay the final FG delivery date.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {criticalCount > 0 && (
              <button
                type="button"
                onClick={() => setFilterCriticalOnly(!filterCriticalOnly)}
                className={`px-2 py-0.5 rounded font-semibold cursor-pointer inline-flex items-center gap-1 border transition-colors ${
                  filterCriticalOnly
                    ? 'bg-rose-600 text-white border-rose-500'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Filter className="w-3 h-3" />
                <span>{filterCriticalOnly ? 'Show All Materials' : `Filter Critical (${criticalCount})`}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setHighlightCriticalPath(!highlightCriticalPath)}
              className={`px-2.5 py-0.5 rounded font-bold cursor-pointer inline-flex items-center gap-1 transition-all ${
                highlightCriticalPath
                  ? 'bg-amber-400 text-slate-950 shadow-2xs'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              <Zap className="w-3 h-3 fill-current" />
              <span>Critical Path: {highlightCriticalPath ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left min-w-[680px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
              <th className="py-2.5 px-3 w-72 border-r border-slate-200">
                <div className="flex items-center justify-between">
                  <span>BOM Component</span>
                  <span className="text-xs font-semibold text-slate-500">Slack / Cov</span>
                </div>
              </th>
              <th colSpan={daysHeader.length} className="py-2.5 px-3 bg-slate-100/90">
                <div className="flex items-center justify-between px-2 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold">{week.month || 'AUG 2026'} — WEEK {week.weekNo} ({week.startDate} to {week.endDate})</span>
                  </div>

                  <div className="flex items-center gap-3 font-normal normal-case text-xs">
                    {!highlightCriticalPath && (
                      <button
                        type="button"
                        onClick={() => setHighlightCriticalPath(true)}
                        className="px-2.5 py-1 rounded font-bold cursor-pointer inline-flex items-center gap-1.5 text-xs bg-rose-50 text-rose-700 border border-rose-300 hover:bg-rose-100"
                        title="Highlight dependencies directly impacting final delivery date"
                      >
                        <Zap className="w-3.5 h-3.5 text-rose-600 fill-current" />
                        <span>Highlight Critical Path</span>
                      </button>
                    )}

                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" />
                        <span className="text-emerald-900 font-semibold">Green (OK)</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-sm bg-rose-600 inline-block" />
                        <span className="text-rose-900 font-semibold">Red (Deficit)</span>
                      </span>
                      {highlightCriticalPath && (
                        <span className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-sm bg-amber-400 border border-amber-600 inline-block" />
                          <span className="text-amber-900 font-bold">⚡ Critical Arrival</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </th>
            </tr>

            <tr className="bg-slate-50 text-slate-700 text-xs border-b border-slate-200 font-semibold">
              <th className="py-2 px-3 border-r border-slate-200 font-mono text-xs">
                {fgCode} ({displayList.length} Materials)
              </th>
              {daysHeader.map((day) => (
                <th
                  key={day.date}
                  className="py-1.5 px-1 text-center border-r border-slate-200 min-w-[76px] sm:min-w-[84px]"
                >
                  <div className="font-bold text-slate-800 text-xs leading-tight">
                    {day.date.split('-')[2] || day.dayLabel.split(' ')[0]}
                  </div>
                  <div className="text-xs text-slate-500 font-medium uppercase leading-tight mt-0.5">
                    {day.dayOfWeek}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {displayList.map(({ comp, sim, coveragePercent, isCriticalPath, slackDays, impact }) => {
              const isSelected = selectedCompId === comp.id;

              return (
                <React.Fragment key={comp.id}>
                  <tr
                    onClick={() => setSelectedCompId(isSelected ? null : comp.id)}
                    className={`cursor-pointer transition-colors h-11 ${
                      isSelected
                        ? 'bg-indigo-50/60'
                        : highlightCriticalPath && isCriticalPath
                        ? 'bg-rose-50/40 hover:bg-rose-50/70 border-l-4 border-l-rose-600'
                        : highlightCriticalPath
                        ? 'opacity-85 hover:opacity-100 hover:bg-slate-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-3 border-r border-slate-200 align-middle">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate pr-1">
                          <div className="flex items-center gap-1.5">
                            {highlightCriticalPath && isCriticalPath && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-xs font-black uppercase tracking-tight shrink-0">
                                ⚡ CRITICAL
                              </span>
                            )}
                            <span className="font-semibold text-slate-900 text-xs sm:text-sm truncate" title={comp.componentDescription}>
                              {comp.componentDescription}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 truncate font-mono mt-0.5">
                            {comp.componentCode} • {comp.bomQty} {comp.uom}/FG
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
                              slackDays < 0
                                ? 'bg-rose-600 text-white'
                                : slackDays <= 1
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                            title={impact}
                          >
                            {slackDays < 0 ? `${slackDays}d` : `+${slackDays}d`}
                          </span>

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
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isSelected ? 'rotate-180 text-indigo-600' : ''}`} />
                        </div>
                      </div>
                    </td>

                    {sim.days.map((day) => {
                      const isCritical = day.status === 'CRITICAL_STOPPAGE';
                      const isWarning = day.status === 'WARNING';
                      const hasInward = day.totalInwardToday > 0;
                      const isCriticalDelivery = highlightCriticalPath && isCriticalPath && hasInward;

                      return (
                        <td
                          key={day.date}
                          className="py-1 px-1 border-r border-slate-200 text-center align-middle"
                        >
                          <div
                            className={`w-full h-8.5 sm:h-9 rounded flex items-center justify-center px-1.5 text-xs font-bold transition-all shadow-xs relative ${
                              isCritical
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : isWarning
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : day.isWorkingDay
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-slate-300 text-slate-700'
                            } ${
                              highlightCriticalPath && isCritical
                                ? 'ring-2 ring-rose-500 ring-offset-0.5'
                                : highlightCriticalPath && isCriticalDelivery
                                ? 'ring-2 ring-amber-400 ring-offset-0.5'
                                : ''
                            }`}
                            title={`${comp.componentCode} on ${day.dayLabel}: ${
                              isCritical
                                ? `Deficit: -${day.deficitToday} ${comp.uom} (Critical Path: Halts line & delays FG delivery)`
                                : hasInward
                                ? `Arrival: +${day.totalInwardToday} ${comp.uom} (${isCriticalDelivery ? 'Critical Path Gating Task' : 'Safe Inward'})`
                                : `Stock: ${day.endingStock} ${comp.uom}`
                            }`}
                          >
                            {hasInward ? (
                              <span className="flex items-center gap-1 truncate font-mono text-xs">
                                {isCriticalDelivery && (
                                  <Zap className="w-2.5 h-2.5 text-amber-300 fill-current shrink-0" />
                                )}
                                <Truck className="w-2.5 h-2.5 shrink-0" />
                                <span>+{day.totalInwardToday}</span>
                              </span>
                            ) : isCritical ? (
                              <div className="flex items-center gap-1">
                                {highlightCriticalPath && <Zap className="w-2.5 h-2.5 fill-current shrink-0" />}
                                <span className="uppercase text-xs font-black tracking-wide">STOP</span>
                              </div>
                            ) : day.isWorkingDay ? (
                              <span className="opacity-95 text-xs font-semibold">OK</span>
                            ) : (
                              <span className="text-xs opacity-75 font-semibold">OFF</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {isSelected && (
                    <tr className="bg-slate-900 text-white">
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
    </div>
  );
};
