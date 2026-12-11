import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Factory,
  Gauge,
  XCircle
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Stat } from '../../../../ui';
import {
  CapacityCriticality,
  CapacityForecastResult,
  LineCapacitySummary,
  LineCapacityWeekResult,
  WeekDefinition
} from '../../types';
import { LineCapacityHeaderAndForecast } from './LineCapacityHeaderAndForecast';
import { LineCapacityCard } from './LineCapacityCard';

interface OperationalLineCapacityViewProps {
  capacityResult: LineCapacityWeekResult;
  capacityForecast?: CapacityForecastResult;
  weeks: WeekDefinition[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  selectedWeekId: string;
  onSelectWeek: (weekId: string) => void;
  onToday?: () => void;
  canManage?: boolean;
  loading?: boolean;
  togglingLine?: string | null;
  error?: string | null;
  onClearError?: () => void;
  onToggleSunday: (lineName: string, enabled: boolean) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
  onNavigateToMaster?: () => void;
}

export const OperationalLineCapacityView: React.FC<OperationalLineCapacityViewProps> = ({
  capacityResult,
  capacityForecast,
  weeks,
  selectedMonth,
  onSelectMonth,
  selectedWeekId,
  onSelectWeek,
  onToday,
  canManage = false,
  loading = false,
  togglingLine = null,
  error = null,
  onClearError,
  onToggleSunday,
  onRefresh,
  onNavigateToMaster
}) => {
  const [selectedMiniFactory, setSelectedMiniFactory] = useState<string>('ALL');
  const [expandedLines, setExpandedLines] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<'ALL' | CapacityCriticality>('ALL');

  const monthWeeks = useMemo(
    () => weeks.filter((w) => w.month === selectedMonth).sort((a, b) => a.weekNo - b.weekNo),
    [weeks, selectedMonth]
  );

  const shiftsLimitPerDay = capacityResult.config.shiftsPerDay || 3;

  const miniFactories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; overLimit: number }>();
    capacityResult.lines.forEach((line) => {
      const mf = line.miniFactory || 'Pumps_Division';
      const entry = map.get(mf) || { name: mf, count: 0, overLimit: 0 };
      entry.count += 1;
      if (line.requiredShiftsPerDay > shiftsLimitPerDay) {
        entry.overLimit += 1;
      }
      map.set(mf, entry);
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [capacityResult.lines, shiftsLimitPerDay]);

  const activeMiniFactory =
    selectedMiniFactory === 'ALL' ||
    miniFactories.some((mf) => mf.name === selectedMiniFactory)
      ? selectedMiniFactory
      : 'ALL';

  const visibleLines = useMemo(() => {
    return capacityResult.lines.filter((line) => {
      const matchesMf =
        activeMiniFactory === 'ALL' || (line.miniFactory || 'Pumps_Division') === activeMiniFactory;
      const matchesStatus = statusFilter === 'ALL' || line.criticality === statusFilter;
      return matchesMf && matchesStatus;
    });
  }, [capacityResult.lines, activeMiniFactory, statusFilter]);

  const overThreeShiftsLines = useMemo(
    () =>
      capacityResult.lines.filter((line) => line.requiredShiftsPerDay > shiftsLimitPerDay),
    [capacityResult.lines, shiftsLimitPerDay]
  );

  const hasDefinedWeeks = capacityResult.hasDefinedWeeks ?? monthWeeks.length > 0;
  const hasNoCapacityMaster =
    capacityResult.capacityMasterCount !== undefined && capacityResult.capacityMasterCount === 0;

  const toggleExpandLine = (lineName: string) => {
    setExpandedLines((prev) => ({ ...prev, [lineName]: !prev[lineName] }));
  };

  return (
    <div className="space-y-4">
      <LineCapacityHeaderAndForecast
        capacityResult={capacityResult}
        capacityForecast={capacityForecast}
        monthWeeks={monthWeeks}
        selectedMonth={selectedMonth}
        onSelectMonth={onSelectMonth}
        onSelectWeek={onSelectWeek}
        onToday={onToday}
        canManage={canManage}
        loading={loading}
        error={error}
        onClearError={onClearError}
        onRefresh={onRefresh}
        onNavigateToMaster={onNavigateToMaster}
        hasNoCapacityMaster={hasNoCapacityMaster}
        hasDefinedWeeks={hasDefinedWeeks}
        overThreeShiftsLines={overThreeShiftsLines}
        shiftsLimitPerDay={shiftsLimitPerDay}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        activeMiniFactory={activeMiniFactory}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label="Active production lines"
          value={capacityResult.totals.totalLines}
          hint={`${capacityResult.totals.lowLinesCount} low · ${capacityResult.totals.mediumLinesCount} med · ${capacityResult.totals.criticalLinesCount} crit`}
        />

        <Stat
          label="Weekly gross demand"
          value={capacityResult.totals.totalGrossTarget.toLocaleString()}
          hint={`FGs across ${capacityResult.week.weekLabel}`}
        />

        <Stat
          label="Required / available hours"
          value={`${capacityResult.totals.totalRequiredHours.toLocaleString()} / ${capacityResult.totals.totalAvailableHours.toLocaleString()} h`}
          hint={`Overall load: ${capacityResult.totals.overallUtilizationPct}% (${capacityResult.totals.totalRequiredShifts} / ${capacityResult.totals.totalAvailableShifts} shifts)`}
        />

        <Stat
          label={`Lines over ${shiftsLimitPerDay} shifts / day`}
          value={overThreeShiftsLines.length}
          tone={overThreeShiftsLines.length > 0 ? 'danger' : 'ok'}
          hint={
            overThreeShiftsLines.length > 0
              ? 'Requires Sunday shift or load leveling'
              : 'All lines within 3-shift capacity'
          }
        />
      </div>

      <Card className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Mini-factory tabs">
          <Button
            type="button"
            role="tab"
            aria-selected={activeMiniFactory === 'ALL'}
            variant={activeMiniFactory === 'ALL' ? 'primary' : 'secondary'}
            size="sm"
            icon={Factory}
            onClick={() => setSelectedMiniFactory('ALL')}
          >
            All mini-factories ({capacityResult.lines.length})
          </Button>

          {miniFactories.map((mf) => {
            const active = activeMiniFactory === mf.name;
            return (
              <Button
                key={mf.name}
                type="button"
                role="tab"
                aria-selected={active}
                variant={active ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setSelectedMiniFactory(mf.name)}
              >
                <span>{mf.name.replace(/_/g, ' ')}</span>
                <span className="tabular-nums opacity-80">({mf.count})</span>
                {mf.overLimit > 0 && <Badge tone="danger">{mf.overLimit}</Badge>}
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 bg-sunken p-1 rounded-lg border border-line self-start sm:self-auto">
          {(['ALL', 'CRITICAL', 'MEDIUM', 'LOW'] as const).map((st) => (
            <Button
              key={st}
              type="button"
              variant={statusFilter === st ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setStatusFilter(st)}
            >
              {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
      </Card>

      {visibleLines.length === 0 ? (
        <Card>
          <EmptyState
            title={
              hasNoCapacityMaster
                ? 'No line capacity master uploaded yet'
                : 'No production lines match this filter'
            }
            body={
              hasNoCapacityMaster
                ? 'Upload a capacity CSV or add FG output/hr rates in Line Capacity Master along with a monthly plan to view shift utilization.'
                : 'Upload a monthly plan for this month or clear your mini-factory or status filters to see active lines.'
            }
            action={
              hasNoCapacityMaster && onNavigateToMaster ? (
                <Button type="button" variant="primary" size="md" onClick={onNavigateToMaster}>
                  Upload capacity CSV
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleLines.map((line: LineCapacitySummary) => (
            <LineCapacityCard
              key={line.line}
              line={line}
              shiftsLimitPerDay={shiftsLimitPerDay}
              isExpanded={!!expandedLines[line.line]}
              isToggling={togglingLine === line.line}
              canManage={canManage}
              hasDefinedWeeks={hasDefinedWeeks}
              onToggleExpand={() => toggleExpandLine(line.line)}
              onToggleSunday={onToggleSunday}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted px-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-ok-ink" /> Low (&lt;85%)
          </span>
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-warn-ink" /> Medium (85%–100%)
          </span>
          <span className="inline-flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-danger-ink" /> Critical (&gt;100% / &gt;
            {shiftsLimitPerDay} shifts/day)
          </span>
        </div>
        <div className="tabular-nums">
          Formula: Required hours = Gross target ÷ (Output/hr × Efficiency); Shifts = Hours ÷{' '}
          {capacityResult.config.hoursPerShift}h
        </div>
      </div>
    </div>
  );
};
