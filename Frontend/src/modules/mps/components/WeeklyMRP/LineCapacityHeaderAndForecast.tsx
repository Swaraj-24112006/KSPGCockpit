import React from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Lock,
  RefreshCw,
  Settings2,
  TrendingUp,
  X
} from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../../../ui';
import {
  CapacityCriticality,
  CapacityForecastResult,
  LineCapacityWeekResult,
  WeekDefinition
} from '../../types';
import { MonthSelect, TodayButton } from '../PeriodControls';
import { matchesMiniFactoryFilter } from '../../utils/lineCapacityEngine';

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
        <Banner
          tone="danger"
          action={
            onClearError ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearError}
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </Button>
            ) : undefined
          }
        >
          {error}
        </Banner>
      )}

      {(hasNoCapacityMaster || !hasDefinedWeeks) && (
        <div className="space-y-2">
          {hasNoCapacityMaster && (
            <Banner
              tone="warn"
              title="No line capacity master rates uploaded yet"
              action={
                onNavigateToMaster ? (
                  <Button type="button" variant="primary" size="sm" onClick={onNavigateToMaster}>
                    Open capacity master
                  </Button>
                ) : undefined
              }
            >
              Upload your FG output/hr and efficiency CSV (or add rates manually) to calculate real shift utilization.
            </Banner>
          )}

          {!hasDefinedWeeks && (
            <Banner tone="info" title={`No calendar week definitions found for ${selectedMonth}`}>
              Using a default 7-day fallback window ({capacityResult.week.startDate} to{' '}
              {capacityResult.week.endDate}). Define weeks in Monthly Calendar before toggling Sunday shifts.
            </Banner>
          )}
        </div>
      )}

      {overThreeShiftsLines.length > 0 && (
        <Card
          id="capacity-critical-banner"
          stripe="danger"
          className="bg-danger-tint flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-danger text-white shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-danger-ink flex items-center gap-2">
                <span>
                  Critical capacity overload: {overThreeShiftsLines.length} line
                  {overThreeShiftsLines.length > 1 ? 's exceed' : ' exceeds'} {shiftsLimitPerDay} shifts/day
                </span>
              </div>
              <p className="text-xs text-ink mt-1 leading-relaxed tabular-nums">
                {overThreeShiftsLines
                  .map(
                    (l) =>
                      `${l.line} (${l.requiredShiftsPerDay.toFixed(2)} shifts/day, ${l.utilizationPct.toFixed(1)}%)`
                  )
                  .join(' · ')}{' '}
                — Enable Sunday operation for {capacityResult.week.weekLabel} or shift FG backlog to restore feasibility.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={statusFilter === 'CRITICAL' ? 'secondary' : 'danger'}
            size="sm"
            onClick={() => setStatusFilter(statusFilter === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
            className="shrink-0 self-start lg:self-center"
          >
            {statusFilter === 'CRITICAL'
              ? 'Show all lines'
              : `Filter critical (${overThreeShiftsLines.length})`}
          </Button>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-ink flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand shrink-0" />
              Operational line capacity and shift heatmap
            </h1>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
              Weekly assembly load vs. available hours ({capacityResult.config.hoursPerShift}h/shift ×{' '}
              {capacityResult.config.shiftsPerDay} shifts/day, fallback eff{' '}
              {capacityResult.config.defaultEfficiencyPct}%). Sundays excluded unless toggled on.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={RefreshCw}
                loading={loading}
                onClick={() => onRefresh()}
              >
                Refresh
              </Button>
            )}
            {onNavigateToMaster && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Settings2}
                onClick={onNavigateToMaster}
              >
                Capacity master
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-sunken border border-line rounded-lg px-2.5 h-9">
              <Calendar className="w-3.5 h-3.5 text-brand shrink-0" />
              <MonthSelect
                value={selectedMonth}
                onChange={onSelectMonth}
                className="bg-transparent text-xs font-semibold text-ink focus:outline-none cursor-pointer"
              />
            </div>
            {onToday && <TodayButton onClick={onToday} />}

            <div className="flex flex-wrap items-center gap-1 bg-sunken border border-line p-1 rounded-lg">
              {monthWeeks.map((w) => {
                const isSelected = w.id === capacityResult.week.id;
                return (
                  <Button
                    key={w.id}
                    type="button"
                    variant={isSelected ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => onSelectWeek(w.id)}
                  >
                    <span className="tabular-nums">
                      W{w.weekNo} ({w.startDate.slice(5)}..{w.endDate.slice(5)})
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>

          {!canManage && (
            <Badge tone="warn">
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>View-only (Production role required for Sunday toggles)</span>
              </span>
            </Badge>
          )}
        </div>
      </Card>

      {capacityForecast &&
        capacityForecast.upcomingWeeks.length > 0 &&
        (() => {
          const scopedAlerts = capacityForecast.alerts.filter((a) =>
            matchesMiniFactoryFilter(a.miniFactory, activeMiniFactory)
          );
          const upcomingLabel = capacityForecast.upcomingWeeks.map((w) => `W${w.weekNo}`).join(', ');
          const critCount = scopedAlerts.filter((a) => a.severity === 'CRITICAL').length;
          const warnCount = scopedAlerts.filter((a) => a.severity === 'WARNING').length;

          if (scopedAlerts.length === 0) {
            return (
              <Card
                id="capacity-forecast-strip"
                stripe="ok"
                className="bg-ok-tint px-4 py-2.5 text-xs text-ok-ink flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">
                    Forward capacity forecast ({upcomingLabel}):
                  </span>
                  <span>
                    All upcoming weeks are projected below{' '}
                    {capacityForecast.warningThresholdShiftsPerDay} shifts/day.
                  </span>
                </div>
              </Card>
            );
          }

          return (
            <Card
              id="capacity-forecast-strip"
              stripe={critCount > 0 ? 'danger' : 'warn'}
              className="px-4 py-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <TrendingUp
                    className={`w-4 h-4 shrink-0 ${
                      critCount > 0 ? 'text-danger-ink' : 'text-warn-ink'
                    }`}
                  />
                  <span className="text-xs font-semibold text-ink">
                    Upcoming capacity forecast alert ({upcomingLabel})
                  </span>
                  {critCount > 0 && (
                    <Badge tone="danger">
                      {critCount} critical (&gt;{capacityForecast.criticalThresholdShiftsPerDay} s/d)
                    </Badge>
                  )}
                  {warnCount > 0 && (
                    <Badge tone="warn">
                      {warnCount} warning (&ge;{capacityForecast.warningThresholdShiftsPerDay} s/d)
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-ink-muted">
                  Click a flagged week pill to inspect load and Sunday schedule
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {scopedAlerts.map((alert) => {
                  const isCrit = alert.severity === 'CRITICAL';
                  const topDriver = alert.topFGs[0];
                  return (
                    <Button
                      key={`${alert.line}-${alert.weekId}`}
                      type="button"
                      variant={isCrit ? 'danger' : 'secondary'}
                      size="sm"
                      onClick={() => onSelectWeek(alert.weekId)}
                      title={`${alert.line} in W${alert.weekNo} (${alert.startDate}..${alert.endDate}): ${alert.plannedUnits.toLocaleString()} planned pcs, ${alert.requiredHours.toFixed(1)}h / ${alert.availableHours.toFixed(1)}h (${alert.utilizationPct.toFixed(0)}%)${topDriver ? ` · Top FG: ${topDriver.fgCode} (${topDriver.plannedQty.toLocaleString()})` : ''}`}
                    >
                      <span className="font-semibold">{alert.line}</span>
                      <span className="tabular-nums opacity-85">W{alert.weekNo}</span>
                      <span className="font-semibold tabular-nums">
                        {alert.requiredShiftsPerDay.toFixed(2)} s/d
                      </span>
                      <span className="opacity-75 tabular-nums">
                        ({alert.utilizationPct.toFixed(0)}%)
                      </span>
                    </Button>
                  );
                })}
              </div>
            </Card>
          );
        })()}
    </>
  );
};
