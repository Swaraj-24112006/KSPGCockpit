import React from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Lock,
  RefreshCw,
  Settings2,
  TrendingUp,
  X,
  XCircle
} from 'lucide-react';
import {
  CapacityCriticality,
  CapacityForecastResult,
  LineCapacityWeekResult,
  WeekDefinition
} from '../../types';
import { MonthSelect, TodayButton } from '../PeriodControls';

interface LineCapacityHeaderAndForecastProps {
  capacityResult: LineCapacityWeekResult;
  capacityForecast?: CapacityForecastResult;
  monthWeeks: WeekDefinition[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  onSelectWeek: (weekId: string) => void;
  onToday?: () => void;
  canManage: boolean;
  loading: boolean;
  error: string | null;
  onClearError?: () => void;
  onRefresh?: () => Promise<void> | void;
  onNavigateToMaster?: () => void;
  hasNoCapacityMaster: boolean;
  hasDefinedWeeks: boolean;
  overThreeShiftsLines: LineCapacityWeekResult['lines'];
  shiftsLimitPerDay: number;
  statusFilter: 'ALL' | CapacityCriticality;
  setStatusFilter: (val: 'ALL' | CapacityCriticality) => void;
  activeMiniFactory: string;
}

export const LineCapacityHeaderAndForecast: React.FC<LineCapacityHeaderAndForecastProps> = ({
  capacityResult,
  capacityForecast,
  monthWeeks,
  selectedMonth,
  onSelectMonth,
  onSelectWeek,
  onToday,
  canManage,
  loading,
  error,
  onClearError,
  onRefresh,
  onNavigateToMaster,
  hasNoCapacityMaster,
  hasDefinedWeeks,
  overThreeShiftsLines,
  shiftsLimitPerDay,
  statusFilter,
  setStatusFilter,
  activeMiniFactory
}) => {
  return (
    <>
      {error && (
        <div className="flex items-center justify-between bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm shadow-sm">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          {onClearError && (
            <button onClick={onClearError} className="text-rose-600 hover:text-rose-800">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {(hasNoCapacityMaster || !hasDefinedWeeks) && (
        <div className="space-y-2">
          {hasNoCapacityMaster && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 border border-amber-300 text-amber-950 px-4 py-3 rounded-xl text-xs shadow-xs">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <span className="font-bold">No Line Capacity Master rates uploaded yet.</span>{' '}
                  <span>
                    Upload your FG Output/Hr &amp; Efficiency CSV (or add rates manually) to calculate real shift utilization.
                  </span>
                </div>
              </div>
              {onNavigateToMaster && (
                <button
                  type="button"
                  onClick={onNavigateToMaster}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 cursor-pointer"
                >
                  Open Capacity Master
                </button>
              )}
            </div>
          )}

          {!hasDefinedWeeks && (
            <div className="flex items-center gap-2.5 bg-slate-100 border border-slate-300 text-slate-800 px-4 py-2.5 rounded-xl text-xs">
              <Calendar className="w-4 h-4 text-slate-600 shrink-0" />
              <div>
                <span className="font-bold">No calendar week definitions found for {selectedMonth}.</span>{' '}
                <span>
                  Using a default 7-day fallback window ({capacityResult.week.startDate} to {capacityResult.week.endDate}). Define weeks in Monthly Calendar before toggling Sunday shifts.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {overThreeShiftsLines.length > 0 && (
        <div
          id="capacity-critical-banner"
          className="bg-gradient-to-r from-rose-700 to-red-600 text-white p-4 rounded-xl shadow-md border border-rose-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white/15 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                <span>
                  CRITICAL CAPACITY OVERLOAD: {overThreeShiftsLines.length} Line
                  {overThreeShiftsLines.length > 1 ? 's Exceed' : ' Exceeds'} {shiftsLimitPerDay} Shifts/Day
                </span>
              </div>
              <p className="text-xs text-rose-100 mt-1 leading-relaxed">
                {overThreeShiftsLines
                  .map(
                    (l) =>
                      `${l.line} (${l.requiredShiftsPerDay.toFixed(2)} shifts/day, ${l.utilizationPct.toFixed(1)}%)`
                  )
                  .join(' • ')}{' '}
                — Enable Sunday operation for {capacityResult.week.weekLabel} or shift FG backlog to restore feasibility.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
            className="px-3 py-1.5 rounded-lg bg-white text-rose-700 font-bold text-xs hover:bg-rose-50 transition-colors shrink-0 self-start lg:self-center"
          >
            {statusFilter === 'CRITICAL' ? 'Show All Lines' : `Filter Critical (${overThreeShiftsLines.length})`}
          </button>
        </div>
      )}

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              Operational Line Capacity &amp; Shift Heatmap
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Weekly assembly load vs. available hours ({capacityResult.config.hoursPerShift}h/shift ×{' '}
              {capacityResult.config.shiftsPerDay} shifts/day, fallback eff{' '}
              {capacityResult.config.defaultEfficiencyPct}%). Sundays excluded unless toggled ON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                type="button"
                onClick={() => onRefresh()}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-300 hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            {onNavigateToMaster && (
              <button
                type="button"
                onClick={onNavigateToMaster}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Capacity Master
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              />
            </div>
            {onToday && <TodayButton onClick={onToday} />}

            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {monthWeeks.map((w) => {
                const isSelected = w.id === capacityResult.week.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onSelectWeek(w.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    W{w.weekNo} ({w.startDate.slice(5)}..{w.endDate.slice(5)})
                  </button>
                );
              })}
            </div>
          </div>

          {!canManage && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
              <Lock className="w-3 h-3 text-amber-600" />
              <span>View-only (Production role required for Sunday toggles)</span>
            </div>
          )}
        </div>
      </div>

      {capacityForecast && capacityForecast.upcomingWeeks.length > 0 && (() => {
        const scopedAlerts = capacityForecast.alerts.filter(
          (a) => activeMiniFactory === 'ALL' || (a.miniFactory || 'Pumps_Division') === activeMiniFactory
        );
        const upcomingLabel = capacityForecast.upcomingWeeks
          .map((w) => `W${w.weekNo}`)
          .join(', ');
        const critCount = scopedAlerts.filter((a) => a.severity === 'CRITICAL').length;
        const warnCount = scopedAlerts.filter((a) => a.severity === 'WARNING').length;

        if (scopedAlerts.length === 0) {
          return (
            <div
              id="capacity-forecast-strip"
              className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-xs"
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">
                  Forward Capacity Forecast ({upcomingLabel}):
                </span>
                <span>
                  All upcoming weeks are projected below{' '}
                  {capacityForecast.warningThresholdShiftsPerDay} shifts/day.
                </span>
              </div>
            </div>
          );
        }

        return (
          <div
            id="capacity-forecast-strip"
            className={`rounded-xl border px-4 py-3 shadow-xs space-y-2 ${
              critCount > 0
                ? 'bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 border-rose-300'
                : 'bg-amber-50/80 border-amber-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp
                  className={`w-4 h-4 shrink-0 ${critCount > 0 ? 'text-rose-600' : 'text-amber-600'}`}
                />
                <span className="text-xs font-extrabold text-slate-900">
                  Upcoming Capacity Forecast Alert ({upcomingLabel})
                </span>
                {critCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-rose-600 text-white">
                    {critCount} Critical (&gt;{capacityForecast.criticalThresholdShiftsPerDay} s/d)
                  </span>
                )}
                {warnCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white">
                    {warnCount} Warning (&ge;{capacityForecast.warningThresholdShiftsPerDay} s/d)
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-600">
                Click a flagged week pill to inspect that week&apos;s load &amp; Sunday schedule
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {scopedAlerts.map((alert) => {
                const isCrit = alert.severity === 'CRITICAL';
                const topDriver = alert.topFGs[0];
                return (
                  <button
                    key={`${alert.line}-${alert.weekId}`}
                    type="button"
                    onClick={() => onSelectWeek(alert.weekId)}
                    title={`${alert.line} in W${alert.weekNo} (${alert.startDate}..${alert.endDate}): ${alert.plannedUnits.toLocaleString()} planned pcs, ${alert.requiredHours.toFixed(1)}h / ${alert.availableHours.toFixed(1)}h (${alert.utilizationPct.toFixed(0)}%)${topDriver ? ` • Top FG: ${topDriver.fgCode} (${topDriver.plannedQty.toLocaleString()})` : ''}`}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                      isCrit
                        ? 'bg-white border-rose-300 text-rose-900 hover:bg-rose-100/80 shadow-2xs'
                        : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100/80 shadow-2xs'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isCrit ? 'bg-rose-600' : 'bg-amber-500'}`}
                    />
                    <span className="font-bold">{alert.line}</span>
                    <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-mono text-xs">
                      W{alert.weekNo}
                    </span>
                    <span
                      className={`font-mono font-extrabold ${
                        isCrit ? 'text-rose-700' : 'text-amber-800'
                      }`}
                    >
                      {alert.requiredShiftsPerDay.toFixed(2)} s/d
                    </span>
                    <span className="text-xs text-slate-500">
                      ({alert.utilizationPct.toFixed(0)}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}
    </>
  );
};
