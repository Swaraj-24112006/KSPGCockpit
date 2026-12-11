import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Factory,
  Gauge,
  XCircle
} from 'lucide-react';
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

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Active Production Lines</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalLines}
          </div>
          <div className="flex items-center gap-2 mt-1.5 text-xs font-semibold">
            <span className="text-emerald-700">{capacityResult.totals.lowLinesCount} Low</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700">{capacityResult.totals.mediumLinesCount} Med</span>
            <span className="text-slate-300">•</span>
            <span className="text-rose-700">{capacityResult.totals.criticalLinesCount} Crit</span>
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Weekly Gross Demand</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalGrossTarget.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1.5">
            FGs across {capacityResult.week.weekLabel}
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Required / Available Hours</div>
          <div className="text-2xl font-extrabold text-slate-900 font-mono mt-1">
            {capacityResult.totals.totalRequiredHours.toLocaleString()}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {capacityResult.totals.totalAvailableHours.toLocaleString()} h
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1.5 font-mono">
            Overall Load: {capacityResult.totals.overallUtilizationPct}% ({capacityResult.totals.totalRequiredShifts} /{' '}
            {capacityResult.totals.totalAvailableShifts} shifts)
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border shadow-sm ${
            overThreeShiftsLines.length > 0
              ? 'bg-rose-50 border-rose-300'
              : 'bg-emerald-50/60 border-emerald-200'
          }`}
        >
          <div className="text-xs font-medium text-slate-600">
            Lines Over {shiftsLimitPerDay} Shifts / Day
          </div>
          <div
            className={`text-2xl font-extrabold font-mono mt-1 ${
              overThreeShiftsLines.length > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {overThreeShiftsLines.length}
          </div>
          <div className="text-xs text-slate-600 mt-1.5">
            {overThreeShiftsLines.length > 0
              ? 'Requires Sunday shift or load leveling'
              : 'All lines within 3-shift capacity'}
          </div>
        </div>
      </div>

      {/* Mini-Factory Tabs & Criticality Filter */}
      <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Mini-Factory Tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeMiniFactory === 'ALL'}
            onClick={() => setSelectedMiniFactory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeMiniFactory === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Factory className="w-3.5 h-3.5" />
            <span>All Mini-Factories ({capacityResult.lines.length})</span>
          </button>

          {miniFactories.map((mf) => {
            const active = activeMiniFactory === mf.name;
            return (
              <button
                key={mf.name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedMiniFactory(mf.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{mf.name.replace(/_/g, ' ')}</span>
                <span className="font-mono text-xs opacity-80">({mf.count})</span>
                {mf.overLimit > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-xs font-bold bg-rose-600 text-white">
                    {mf.overLimit}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          {(['ALL', 'CRITICAL', 'MEDIUM', 'LOW'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'ALL' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Line Cards Grid */}
      {visibleLines.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center text-slate-500 space-y-2">
          <Gauge className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">
            {hasNoCapacityMaster
              ? 'No Line Capacity Master uploaded yet'
              : 'No production lines match this filter'}
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {hasNoCapacityMaster
              ? 'Upload a Capacity CSV or add FG output/hr rates in Line Capacity Master along with a Monthly Plan to view shift utilization.'
              : 'Upload a Monthly Plan for this month or clear your Mini-Factory / Status filters to see active lines.'}
          </p>
          {hasNoCapacityMaster && onNavigateToMaster && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onNavigateToMaster}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Upload Capacity CSV
              </button>
            </div>
          )}
        </div>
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

      {/* Footer legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Low (&lt;85%)
          </span>
          <span className="inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Medium (85%–100%)
          </span>
          <span className="inline-flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Critical (&gt;100% / &gt;{shiftsLimitPerDay} shifts/day)
          </span>
        </div>
        <div>
          Formula: Required Hours = Gross Target ÷ (Output/Hr × Efficiency); Shifts = Hours ÷ {capacityResult.config.hoursPerShift}h
        </div>
      </div>
    </div>
  );
};
