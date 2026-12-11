import React from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Loader2,
  Sun
} from 'lucide-react';
import { CapacityCriticality, LineCapacitySummary } from '../../types';

const CRITICALITY_STYLES: Record<
  CapacityCriticality,
  {
    card: string;
    badge: string;
    bar: string;
    label: string;
  }
> = {
  CRITICAL: {
    card: 'border-rose-300 bg-rose-50/35 ring-1 ring-rose-200',
    badge: 'bg-rose-600 text-white border-rose-700',
    bar: 'bg-rose-600',
    label: 'CRITICAL',
  },
  MEDIUM: {
    card: 'border-amber-300 bg-amber-50/30 ring-1 ring-amber-200',
    badge: 'bg-amber-500 text-white border-amber-600',
    bar: 'bg-amber-500',
    label: 'MEDIUM',
  },
  LOW: {
    card: 'border-emerald-200 bg-white',
    badge: 'bg-emerald-600 text-white border-emerald-700',
    bar: 'bg-emerald-500',
    label: 'LOW',
  },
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
  const style = CRITICALITY_STYLES[line.criticality];
  const isOverThree = line.requiredShiftsPerDay > shiftsLimitPerDay;
  const cappedBarWidth = Math.min(100, Math.max(0, line.utilizationPct));

  return (
    <div className={`rounded-xl border p-4 shadow-sm transition-all space-y-3 ${style.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-extrabold text-slate-900">{line.line}</h3>
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
              {(line.miniFactory || 'Pumps_Division').replace(/_/g, ' ')}
            </span>
            <span
              className={`text-xs font-extrabold uppercase px-2 py-0.5 rounded border ${style.badge}`}
            >
              {style.label}
              {isOverThree ? ` • >${shiftsLimitPerDay} SHIFTS/DAY` : ''}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
            <span>{line.fgItems.length} FG(s) assigned</span>
            <span>•</span>
            <span>
              {line.materialLostDays > 0 ? (
                <span className="font-semibold text-rose-700">
                  {line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d effective (-{line.materialLostDays}d material delay)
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
          <button
            type="button"
            disabled={!canManage || isToggling || !hasDefinedWeeks || line.line === 'Unassigned'}
            onClick={() => onToggleSunday(line.line, !line.sundayEnabled)}
            title={
              !hasDefinedWeeks
                ? 'Define calendar weeks for this month before toggling Sunday operation'
                : line.line === 'Unassigned'
                ? 'Assign an FG Header & Line before toggling Sunday operation'
                : canManage
                ? `Toggle Sunday operation for ${line.line} in W${line.weekNo}`
                : 'Production role required to toggle Sunday operation'
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              line.sundayEnabled
                ? 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isToggling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sun className={`w-3.5 h-3.5 ${line.sundayEnabled ? 'text-amber-300' : 'text-slate-400'}`} />
            )}
            <span>Sunday: {line.sundayEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <span className="text-xs text-slate-400">Saved per week (W{line.weekNo})</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="font-semibold text-slate-700">Capacity Utilization</span>
          <span
            className={`font-mono font-extrabold ${
              line.utilizationPct > 100
                ? 'text-rose-700'
                : line.utilizationPct >= 85
                ? 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            {line.utilizationPct.toFixed(1)}%
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${style.bar}`}
            style={{ width: `${cappedBarWidth}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
          <div className="text-xs text-slate-500">Balance to Build</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {line.totalBalanceQty.toLocaleString()} pcs
          </div>
          <div className="text-xs text-slate-500 font-medium">
            Gross {line.totalGrossTarget.toLocaleString()}
            {line.totalActualProd > 0 ? ` • -${line.totalActualProd.toLocaleString()} 101` : ''}
            {line.totalPriorBacklog > 0 ? ` (+${line.totalPriorBacklog.toLocaleString()} bklg)` : ''}
          </div>
        </div>

        <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            Hours (Req / Avail)
          </div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {line.totalRequiredHours.toFixed(1)} / {line.availableHours.toFixed(1)}h
          </div>
          <div
            className={`text-xs font-mono font-semibold ${
              line.spareHours < 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {line.spareHours < 0
              ? `${Math.abs(line.spareHours).toFixed(1)}h overload`
              : `+${line.spareHours.toFixed(1)}h spare`}
          </div>
        </div>

        <div className="bg-white/90 p-2.5 rounded-lg border border-slate-200/80">
          <div className="text-xs text-slate-500">Weekly Shifts</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {line.totalRequiredShifts.toFixed(2)} / {line.availableShifts}
          </div>
          <div className="text-xs text-slate-500">
            @ {line.hoursPerShift}h / shift
          </div>
        </div>

        <div
          className={`p-2.5 rounded-lg border ${
            isOverThree
              ? 'bg-rose-100/80 border-rose-300'
              : 'bg-white/90 border-slate-200/80'
          }`}
        >
          <div className="text-xs text-slate-600">Shifts / Day</div>
          <div
            className={`font-mono font-extrabold mt-0.5 ${
              isOverThree ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {line.requiredShiftsPerDay.toFixed(2)} / {line.shiftsPerDay}
          </div>
          <div className="text-xs text-slate-500">
            {isOverThree ? 'Exceeds daily max' : 'Within daily shifts'}
          </div>
        </div>
      </div>

      {line.materialLostDays > 0 && (
        <div className="flex items-start gap-2 text-xs text-rose-900 bg-rose-100/80 border border-rose-300 px-3 py-2 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div>
              <strong>{line.materialLostDays} working day{line.materialLostDays !== 1 ? 's' : ''} lost</strong>{' '}
              due to material shortage ({line.scheduledWorkingDaysCount}d → {line.workingDaysCount}d)
            </div>
            {line.materialBottleneckCode && (
              <div className="text-xs text-rose-800">
                Bottleneck:{' '}
                <strong className="font-mono">{line.materialBottleneckCode}</strong>
                {line.materialBottleneckDesc ? ` (${line.materialBottleneckDesc})` : ''}
                {line.materialReadyDate ? ` • Material ready: ${line.materialReadyDate}` : ' • No delivery ETA in week'}
              </div>
            )}
          </div>
        </div>
      )}

      {(line.missingHeaderFGs || []).length > 0 && (
        <div className="flex items-center justify-between gap-2 text-xs text-amber-900 bg-amber-100/80 border border-amber-300 px-3 py-1.5 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              No FG Header / Line mapping for:{' '}
              <strong className="font-mono">{(line.missingHeaderFGs || []).join(', ')}</strong>
            </span>
          </div>
        </div>
      )}

      {line.missingCapacityFGs.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-rose-800 bg-rose-100/70 border border-rose-200 px-3 py-1.5 rounded-lg">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
          <span>
            Missing Output/Hr master rate for:{' '}
            <strong className="font-mono">{line.missingCapacityFGs.join(', ')}</strong>
          </span>
        </div>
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
                  isMaterialStarved
                    ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold'
                    : !slot.isWorkingDay
                    ? 'bg-slate-100 border-slate-200 text-slate-400'
                    : slotOver
                    ? 'bg-rose-100 border-rose-300 text-rose-800 font-bold'
                    : slot.utilizationPct >= 85
                    ? 'bg-amber-50 border-amber-200 text-amber-800 font-semibold'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                }`}
                title={
                  isMaterialStarved
                    ? `${slot.date} (${slot.dayOfWeek}): Lost due to material shortage (${line.materialBottleneckCode || 'RM'})`
                    : `${slot.date} (${slot.dayOfWeek}): ${slot.allocatedHours}h / ${slot.availableHours}h`
                }
              >
                <div className="font-bold">{slot.dayOfWeek}</div>
                <div className="font-mono text-xs opacity-80">{slot.date.slice(8)}</div>
                <div className="font-mono mt-0.5">
                  {isMaterialStarved
                    ? 'NO RM'
                    : slot.isWorkingDay
                    ? `${slot.allocatedShifts.toFixed(1)}s`
                    : 'OFF'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-2 border-t border-slate-200/80">
        <button
          type="button"
          onClick={onToggleExpand}
          className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-indigo-700"
        >
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            FG Load Breakdown ({line.fgItems.length} part{line.fgItems.length !== 1 ? 's' : ''})
          </span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {isExpanded && (
          <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-2.5">FG Code</th>
                  <th className="py-2 px-2.5">Description</th>
                  <th className="py-2 px-2.5 text-right">Gross</th>
                  <th className="py-2 px-2.5 text-right">101 Actual</th>
                  <th className="py-2 px-2.5 text-right">Balance Qty</th>
                  <th className="py-2 px-2.5 text-right">Eff Output/Hr</th>
                  <th className="py-2 px-2.5 text-right">Req Hrs</th>
                  <th className="py-2 px-2.5 text-right">Req Shifts</th>
                  <th className="py-2 px-2.5">RM Delay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {line.fgItems.map((fg) => (
                  <tr key={fg.fgCode} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5 font-mono font-bold text-slate-900">
                      {fg.fgCode}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700">{fg.fgDescription}</td>
                    <td className="py-2 px-2.5 text-right font-mono text-slate-500">
                      {fg.grossTarget.toLocaleString()}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono text-emerald-700">
                      {fg.actualProd.toLocaleString()}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">
                      {fg.balanceQty.toLocaleString()}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono">
                      {fg.hasMissingRate ? (
                        <span className="text-rose-600 font-bold">Missing Rate</span>
                      ) : (
                        <span title={`Max ${fg.maxOutputPerHr}/hr @ ${fg.efficiencyPct}%`}>
                          {fg.effectiveOutputPerHr}/hr ({fg.efficiencyPct}%)
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono font-semibold text-slate-900">
                      {fg.requiredHours.toFixed(2)}h
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono text-slate-700">
                      {fg.requiredShifts.toFixed(2)}
                    </td>
                    <td className="py-2 px-2.5 text-xs">
                      {fg.materialLostDays > 0 ? (
                        <span
                          className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-semibold font-mono"
                          title={fg.bottleneckComponentDesc || fg.bottleneckComponentCode}
                        >
                          -{fg.materialLostDays}d ({fg.bottleneckComponentCode || 'RM'})
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-medium">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
