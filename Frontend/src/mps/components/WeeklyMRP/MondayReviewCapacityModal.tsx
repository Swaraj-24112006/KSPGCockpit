import React from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Gauge, Loader2, Sun, X } from 'lucide-react';
import { LineCapacitySummary, LineCapacityWeekResult, WeekDefinition } from '../../types';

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
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-5xl w-full p-5 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Line Capacity &amp; Material Readiness — {selectedWeek.weekLabel} ({selectedMonth})
              </h3>
              <p className="text-xs text-slate-500">
                Load uses cockpit Balance Qty (Plan + Prior Backlog − 101 Actuals) and deducts working days lost to late RM deliveries.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onNavigateToCapacityHeatmap && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToCapacityHeatmap();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Full Heatmap</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary KPIs inside Pop-Up */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="text-slate-500">Scope ({selectedMiniFactory === 'ALL' ? 'All Divisions' : selectedMiniFactory.replace(/_/g, ' ')})</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono mt-0.5">
              {filteredCapacityLines.length} Line{filteredCapacityLines.length !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="text-slate-500">Balance Qty / Gross</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono mt-0.5">
              {filteredCapacityLines.reduce((s, l) => s + l.totalBalanceQty, 0).toLocaleString()}
              <span className="text-xs font-normal text-slate-500">
                {' '}/ {filteredCapacityLines.reduce((s, l) => s + l.totalGrossTarget, 0).toLocaleString()} pcs
              </span>
            </div>
          </div>
          <div className={`border rounded-lg p-3 ${overThreeShiftsCount > 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50/70 border-emerald-200'}`}>
            <div className="text-slate-600">Over 3 Shifts/Day</div>
            <div className={`text-lg font-extrabold font-mono mt-0.5 ${overThreeShiftsCount > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
              {filteredCapacityLines.filter((l) => l.requiredShiftsPerDay > l.shiftsPerDay).length} Line(s)
            </div>
          </div>
          <div className={`border rounded-lg p-3 ${materialDelayedLinesCount > 0 ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-slate-600">Material-Delayed Lines</div>
            <div className={`text-lg font-extrabold font-mono mt-0.5 ${materialDelayedLinesCount > 0 ? 'text-amber-800' : 'text-slate-800'}`}>
              {materialDelayedLinesCount} Line(s)
            </div>
          </div>
        </div>

        {/* Hardening Notices inside Pop-Up */}
        {capacityResult?.capacityMasterCount === 0 && (
          <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg px-3.5 py-2 text-xs">
            <strong>No Line Capacity Master uploaded yet.</strong> Upload FG Output/Hr rates in Line Capacity Master to calculate required shifts.
          </div>
        )}
        {capacityResult?.hasDefinedWeeks === false && (
          <div className="bg-slate-100 border border-slate-300 text-slate-800 rounded-lg px-3.5 py-2 text-xs">
            <strong>No calendar weeks defined for {selectedMonth}.</strong> Using a 7-day fallback window; define weeks in Monthly Calendar before toggling Sunday shifts.
          </div>
        )}

        {/* Line Rows */}
        <div className="overflow-y-auto flex-1 space-y-2.5 pr-1">
          {filteredCapacityLines.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-sm">
              No line capacity records found for the current filter. Configure FG rates in Line Capacity Master.
            </div>
          ) : (
            filteredCapacityLines.map((line) => {
              const isOverThree = line.requiredShiftsPerDay > line.shiftsPerDay;
              const isExpanded = !!capacityModalExpandedLine[line.line];
              const isToggling = togglingLine === line.line;
              return (
                <div
                  key={line.line}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    line.criticality === 'CRITICAL'
                      ? 'bg-rose-50/50 border-rose-300'
                      : line.criticality === 'MEDIUM'
                      ? 'bg-amber-50/40 border-amber-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-slate-900 text-sm">{line.line}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {line.miniFactory.replace(/_/g, ' ')}
                        </span>
                        <span
                          className={`text-xs font-bold uppercase px-2 py-0.5 rounded border ${
                            line.criticality === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : line.criticality === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          {line.criticality} ({line.utilizationPct.toFixed(0)}%)
                        </span>
                        {isOverThree && (
                          <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-rose-600 text-white">
                            {line.requiredShiftsPerDay.toFixed(2)} / {line.shiftsPerDay} shifts/day
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                        <span>
                          Working Days:{' '}
                          <strong className={line.materialLostDays > 0 ? 'text-rose-700' : 'text-slate-900'}>
                            {line.materialLostDays > 0
                              ? `${line.scheduledWorkingDaysCount}d → ${line.workingDaysCount}d (-${line.materialLostDays}d RM)`
                              : `${line.workingDaysCount}d`}
                          </strong>
                        </span>
                        <span>
                          Hours: <strong className="font-mono">{line.totalRequiredHours.toFixed(1)} / {line.availableHours.toFixed(1)}h</strong>
                        </span>
                        <span>
                          Balance: <strong className="font-mono">{line.totalBalanceQty.toLocaleString()} pcs</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {onToggleSunday && (
                        <button
                          type="button"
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
                              ? 'Assign an FG Header & Line before toggling Sunday operation'
                              : canManageLineCapacity
                              ? `Toggle Sunday shift for ${line.line} (${line.weekLabel})`
                              : 'Production role required to toggle Sunday operation'
                          }
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                            line.sundayEnabled
                              ? 'bg-indigo-600 text-white border-indigo-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          } disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer`}
                        >
                          {isToggling ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sun className={`w-3.5 h-3.5 ${line.sundayEnabled ? 'text-amber-300' : 'text-slate-400'}`} />
                          )}
                          <span>Sun: {line.sundayEnabled ? 'ON' : 'OFF'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setCapacityModalExpandedLine((prev) => ({
                            ...prev,
                            [line.line]: !prev[line.line],
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                      >
                        <span>FGs ({line.fgItems.length})</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {line.materialLostDays > 0 && line.materialBottleneckCode && (
                    <div className="text-xs bg-rose-100/80 border border-rose-300 text-rose-900 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap">
                      <span>
                        <strong>Material Shortage Delay:</strong> Bottleneck component{' '}
                        <span className="font-mono font-bold">{line.materialBottleneckCode}</span>
                        {line.materialBottleneckDesc ? ` (${line.materialBottleneckDesc})` : ''} reduces capacity by{' '}
                        <strong>{line.materialLostDays} working day(s)</strong>.
                      </span>
                      <span className="font-mono text-xs font-semibold">
                        {line.materialReadyDate ? `Ready: ${line.materialReadyDate}` : 'No ETA within week'}
                      </span>
                    </div>
                  )}

                  {isExpanded && (
                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-1.5 px-2.5">FG Code</th>
                            <th className="py-1.5 px-2.5">Description</th>
                            <th className="py-1.5 px-2.5 text-right">Balance Qty</th>
                            <th className="py-1.5 px-2.5 text-right">101 Actual</th>
                            <th className="py-1.5 px-2.5 text-right">Eff/Hr</th>
                            <th className="py-1.5 px-2.5 text-right">Req Hrs</th>
                            <th className="py-1.5 px-2.5">Bottleneck / Delay</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {line.fgItems.map((fg) => (
                            <tr key={fg.fgCode}>
                              <td className="py-1.5 px-2.5 font-mono font-bold text-slate-900">{fg.fgCode}</td>
                              <td className="py-1.5 px-2.5 text-slate-700">{fg.fgDescription}</td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-bold">{fg.balanceQty.toLocaleString()}</td>
                              <td className="py-1.5 px-2.5 text-right font-mono text-emerald-700">{fg.actualProd.toLocaleString()}</td>
                              <td className="py-1.5 px-2.5 text-right font-mono">
                                {fg.hasMissingRate ? <span className="text-rose-600 font-bold">Missing</span> : `${fg.effectiveOutputPerHr}/h`}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-semibold">{fg.requiredHours.toFixed(1)}h</td>
                              <td className="py-1.5 px-2.5">
                                {fg.materialLostDays > 0 ? (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-mono text-xs font-semibold">
                                    -{fg.materialLostDays}d ({fg.bottleneckComponentCode || 'RM'})
                                  </span>
                                ) : (
                                  <span className="text-emerald-700">OK</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
