import React from 'react';
import { BarChart3, Lock, X } from 'lucide-react';
import { ExplodedBOMComponentSummary, BOMGanttDaySimulation } from '../../types';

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
    <div className="p-4 bg-slate-900 text-white border-t border-slate-700 space-y-3.5">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-sm">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-4 h-4 text-indigo-400" />
          <span className="font-bold text-slate-100 text-sm sm:text-base">
            Timeline Track Analysis: {component.componentCode} ({component.componentDescription})
          </span>
          {isCriticalPathComp && (
            <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-xs font-bold">
              ⚡ Critical Path Task
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-white cursor-pointer p-1 rounded hover:bg-slate-800 transition-colors"
          title="Close timeline track"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {selectedDaySimulation && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
                <span>1. Opening Inventory:</span>
                {selectedDaySimulation.isEffectiveStockDate ? (
                  <span className="px-1.5 py-0.5 rounded bg-teal-900 text-teal-300 text-xs font-bold">MB52 Baseline</span>
                ) : !selectedDaySimulation.isFrozen ? (
                  <span className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-xs font-bold">Carried Forward</span>
                ) : null}
              </div>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  className={`text-sm sm:text-base font-bold ${
                    selectedDaySimulation.isFrozen
                      ? 'text-slate-400'
                      : selectedDaySimulation.openingStock < 0
                      ? 'text-rose-400'
                      : 'text-white'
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
                    <span className="text-xs text-teal-400 font-sans font-normal" title="Unrestricted Stock + In-Quality Inspection">
                      ({component.unrestrictedStock?.toLocaleString() || (component.totalPhysicalStock - component.inQualityInsp).toLocaleString()} + {component.inQualityInsp.toLocaleString()} QI)
                    </span>
                  )}
              </div>
            </div>
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
              <span className="text-slate-400 block text-xs font-semibold mb-1">2. Vendor Deliveries:</span>
              <span className={`text-sm sm:text-base font-bold ${selectedDaySimulation.isFrozen ? 'text-slate-400' : 'text-emerald-400'}`}>
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `+${selectedDaySimulation.totalInwardToday.toLocaleString()} ${component.uom}`}
              </span>
            </div>
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
              <span className="text-slate-400 block text-xs font-semibold mb-1">3. Production Consumption:</span>
              <span className={`text-sm sm:text-base font-bold ${selectedDaySimulation.isFrozen ? 'text-slate-400' : 'text-rose-300'}`}>
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `-${selectedDaySimulation.dailyReq.toLocaleString()} ${component.uom}`}
              </span>
            </div>
            <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
              <span className="text-slate-400 block text-xs font-semibold mb-1">4. Projected Ending Balance:</span>
              <span
                className={`text-sm sm:text-base font-bold ${
                  selectedDaySimulation.isFrozen
                    ? 'text-slate-400'
                    : selectedDaySimulation.endingStock < 0
                    ? 'text-rose-400 font-black'
                    : 'text-emerald-400'
                }`}
              >
                {selectedDaySimulation.isFrozen
                  ? 'Frozen'
                  : `${selectedDaySimulation.endingStock > 0 ? '+' : ''}${selectedDaySimulation.endingStock.toLocaleString()} ${component.uom}`}
              </span>
            </div>
          </div>
          {effectiveStockDate && days.some((d) => d.isFrozen) && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/90 rounded-lg text-xs text-teal-300 border border-teal-800/50">
              <Lock className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>
                New opening stock ({days.find((d) => d.isEffectiveStockDate)?.openingStock.toLocaleString() || '3,000'} {component.uom}) is effective from <strong>{days.find((d) => d.isEffectiveStockDate)?.dayLabel || effectiveStockDate}</strong>. All previous calculations are frozen.
              </span>
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-700">
        <table className="w-full text-xs font-mono border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-slate-800 text-slate-200 text-center text-xs font-semibold">
              <th className="py-2.5 px-3 text-left w-44 font-sans">Track Metric</th>
              {days.map((d) => (
                <th key={d.date} className="py-2.5 px-2 border-l border-slate-700">
                  <div>{d.dayLabel}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-center">
            <tr>
              <td className="py-2.5 px-3 text-left font-sans text-slate-300 bg-slate-800/60 font-semibold">
                Line Status
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-slate-800">
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs font-bold ${
                      d.isFrozen
                        ? 'bg-slate-700 text-slate-300 border border-slate-600'
                        : d.status === 'CRITICAL_STOPPAGE'
                        ? 'bg-rose-600 text-white'
                        : d.isWorkingDay
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {d.isFrozen ? 'FROZEN' : d.status === 'CRITICAL_STOPPAGE' ? 'HALTED' : d.isWorkingDay ? 'RUNNING' : 'OFF'}
                  </span>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left font-sans text-slate-300 bg-slate-800/60 font-semibold">
                Opening Stock
              </td>
              {days.map((d) => (
                <td
                  key={d.date}
                  className={`py-2 px-2 border-l border-slate-800 font-bold text-xs ${
                    d.isFrozen
                      ? 'text-slate-500'
                      : d.isEffectiveStockDate
                      ? 'text-teal-300 bg-teal-950/60'
                      : 'text-slate-200'
                  }`}
                >
                  {d.isFrozen ? (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Lock className="w-3 h-3" />
                      <span>Frozen</span>
                    </span>
                  ) : (
                    <span>
                      {d.openingStock.toLocaleString()}
                      {d.isEffectiveStockDate && (
                        <span className="ml-1 text-xs text-teal-400 font-normal" title={`MB52 Opening Stock baseline takes effect on ${d.dayLabel}`}>★</span>
                      )}
                    </span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left font-sans text-slate-300 bg-slate-800/60">
                Vendor Arrivals
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-slate-800 text-emerald-400 font-bold text-xs">
                  {d.isFrozen ? (
                    <span className="text-slate-500 text-xs">Frozen</span>
                  ) : d.totalInwardToday > 0 ? (
                    `+${d.totalInwardToday.toLocaleString()}`
                  ) : (
                    '—'
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left font-sans text-slate-300 bg-slate-800/60">
                Daily Burn Req
              </td>
              {days.map((d) => (
                <td key={d.date} className="py-2 px-2 border-l border-slate-800 text-rose-300 text-xs">
                  {d.isFrozen ? (
                    <span className="text-slate-500 text-xs">Frozen</span>
                  ) : d.dailyReq > 0 ? (
                    `-${d.dailyReq.toLocaleString()}`
                  ) : (
                    '—'
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-2.5 px-3 text-left font-sans text-slate-300 bg-slate-800/60 font-semibold">
                Projected Stock
              </td>
              {days.map((d) => (
                <td
                  key={d.date}
                  className={`py-2 px-2 border-l border-slate-800 font-bold text-xs ${
                    d.isFrozen
                      ? 'text-slate-500'
                      : d.endingStock < 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {d.isFrozen ? (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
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
