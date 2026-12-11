import {
  CapacityForecastCell,
  CapacityForecastFGContribution,
  CapacityForecastResult,
  CapacityForecastSeverity,
  LineCapacityConfigState,
  LineCapacityMasterItem,
  MonthlyPlanItem,
  WeekDefinition,
} from '../types';
import {
  DEFAULT_LINE_CAPACITY_CONFIG,
  getWeekWorkingDaysInfo,
  normalizeCapacityLineName,
  resolveEfficiencyRatio,
} from './lineCapacityEngine';

const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface ComputeCapacityForecastParams {
  selectedMonth: string;
  selectedWeekId: string;
  weeks: WeekDefinition[];
  monthlyPlans: MonthlyPlanItem[];
  capacityMasters: LineCapacityMasterItem[];
  fgHeaders?: Array<{
    fgCode: string;
    fgDescription?: string;
    miniFactory?: string;
    line?: string;
  }>;
  config?: Partial<LineCapacityConfigState>;
  warningShiftsPerDay?: number;
  criticalShiftsPerDay?: number;
  maxUpcomingWeeks?: number;
}

/**
 * Classifies an upcoming week's line load by required shifts/day:
 * - CRITICAL: strictly above criticalThreshold (default > 3 shifts/day)
 * - WARNING: at or above warningThreshold (default >= 2.5 shifts/day)
 * - OK: below warningThreshold
 */
export function classifyForecastSeverity(
  requiredShiftsPerDay: number,
  warningThreshold: number = 2.5,
  criticalThreshold: number = 3,
  hasMissingRateWithDemand: boolean = false
): CapacityForecastSeverity {
  if (hasMissingRateWithDemand || requiredShiftsPerDay > criticalThreshold) {
    return 'CRITICAL';
  }
  if (requiredShiftsPerDay >= warningThreshold) {
    return 'WARNING';
  }
  return 'OK';
}

/**
 * Computes forward capacity load across upcoming weeks using planned FG units
 * vs. line output rates and working days (excluding Sundays unless enabled per week).
 * Flags lines from 2.5 shifts/day (WARNING) and above 3 shifts/day (CRITICAL)
 * so planners see bottlenecks before the week arrives.
 */
export function computeCapacityForecast(
  params: ComputeCapacityForecastParams
): CapacityForecastResult {
  const {
    selectedMonth,
    selectedWeekId,
    weeks,
    monthlyPlans,
    capacityMasters,
    fgHeaders = [],
    config: rawConfig,
    warningShiftsPerDay = 2.5,
    maxUpcomingWeeks = 8,
  } = params;

  const defaultEfficiency = resolveEfficiencyRatio(
    rawConfig?.defaultEfficiency,
    DEFAULT_LINE_CAPACITY_CONFIG.defaultEfficiency
  );
  const hoursPerShift =
    rawConfig?.hoursPerShift !== undefined && rawConfig.hoursPerShift > 0
      ? rawConfig.hoursPerShift
      : DEFAULT_LINE_CAPACITY_CONFIG.hoursPerShift;
  const shiftsPerDay =
    rawConfig?.shiftsPerDay !== undefined && rawConfig.shiftsPerDay > 0
      ? rawConfig.shiftsPerDay
      : DEFAULT_LINE_CAPACITY_CONFIG.shiftsPerDay;
  const criticalThresholdShiftsPerDay =
    params.criticalShiftsPerDay !== undefined && params.criticalShiftsPerDay > 0
      ? params.criticalShiftsPerDay
      : shiftsPerDay;

  const sortedAllWeeks = [...weeks].sort((a, b) => {
    const startCmp = (a.startDate || '').localeCompare(b.startDate || '');
    if (startCmp !== 0) return startCmp;
    const monthCmp = a.month.localeCompare(b.month);
    return monthCmp !== 0 ? monthCmp : a.weekNo - b.weekNo;
  });

  const monthWeeks = sortedAllWeeks.filter((w) => w.month === selectedMonth);
  const anchorWeek: WeekDefinition =
    sortedAllWeeks.find((w) => w.id === selectedWeekId) ||
    monthWeeks[0] || {
      id: selectedWeekId || `w-${selectedMonth}-01`,
      month: selectedMonth,
      weekNo: 1,
      weekLabel: 'Week 1',
      startDate: `${selectedMonth}-01`,
      endDate: `${selectedMonth}-07`,
      daysCount: 7,
      workingDays: 6,
    };

  const upcomingWeeks = sortedAllWeeks
    .filter((w) => {
      if (w.id === anchorWeek.id) return false;
      if (w.month === anchorWeek.month) {
        return w.weekNo > anchorWeek.weekNo;
      }
      if (anchorWeek.endDate && w.startDate) {
        return w.startDate > anchorWeek.endDate;
      }
      return w.month > anchorWeek.month;
    })
    .slice(0, maxUpcomingWeeks);

  // Build FG lookups from headers + capacity master records
  const headerByFg = new Map(
    fgHeaders.map((h) => [
      h.fgCode,
      {
        fgDescription: h.fgDescription || '',
        miniFactory: (h.miniFactory || '').trim(),
        line: normalizeCapacityLineName(h.line),
      },
    ])
  );
  const capacityByFg = new Map(capacityMasters.map((c) => [c.fgCode, c]));
  const miniFactoryByLine = new Map<string, string>();
  const knownLines = new Set<string>(
    (rawConfig?.knownLines || []).map((l) => normalizeCapacityLineName(l))
  );

  fgHeaders.forEach((h) => {
    const lineName = normalizeCapacityLineName(h.line);
    if (lineName !== 'Unassigned') knownLines.add(lineName);
    if (h.miniFactory && lineName !== 'Unassigned') {
      miniFactoryByLine.set(lineName, h.miniFactory);
    }
  });
  capacityMasters.forEach((c) => {
    const lineName = normalizeCapacityLineName(
      c.line || headerByFg.get(c.fgCode)?.line
    );
    if (lineName !== 'Unassigned') knownLines.add(lineName);
    const mf = (c.miniFactory || headerByFg.get(c.fgCode)?.miniFactory || '').trim();
    if (mf && !miniFactoryByLine.has(lineName)) {
      miniFactoryByLine.set(lineName, mf);
    }
  });

  const cells: CapacityForecastCell[] = [];

  upcomingWeeks.forEach((wk) => {
    const weekPlans = monthlyPlans.filter((p) => p.month === wk.month);
    const perLineEntries = new Map<string, CapacityForecastFGContribution[]>();
    knownLines.forEach((lineName) => {
      if (lineName !== 'Unassigned') {
        perLineEntries.set(lineName, []);
      }
    });

    weekPlans.forEach((plan) => {
      const plannedQty = Math.max(0, Number(plan.weeklyBreakdown?.[wk.id] || 0));
      if (plannedQty <= 0) return;

      const cap = capacityByFg.get(plan.fgCode);
      const hdr = headerByFg.get(plan.fgCode);
      const lineName = normalizeCapacityLineName(
        cap?.line || hdr?.line || 'Unassigned'
      );
      const miniFactory =
        (cap?.miniFactory || hdr?.miniFactory || '').trim() ||
        miniFactoryByLine.get(lineName) ||
        'Pumps_Division';
      if (lineName !== 'Unassigned' && !miniFactoryByLine.has(lineName)) {
        miniFactoryByLine.set(lineName, miniFactory);
      }

      const maxOutputPerHr = cap ? Number(cap.maxOutputPerHr || 0) : 0;
      const effRatio = resolveEfficiencyRatio(cap?.efficiency, defaultEfficiency);
      const effectiveOutputPerHr =
        maxOutputPerHr > 0 ? round2(maxOutputPerHr * effRatio) : 0;
      const hasMissingRate = maxOutputPerHr <= 0;
      const requiredHours =
        effectiveOutputPerHr > 0 ? plannedQty / effectiveOutputPerHr : 0;

      const list = perLineEntries.get(lineName) || [];
      list.push({
        fgCode: plan.fgCode,
        fgDescription: plan.fgDescription || cap?.fgDescription || hdr?.fgDescription || '',
        plannedQty,
        effectiveOutputPerHr,
        requiredHours: round2(requiredHours),
        hasMissingRate,
      });
      perLineEntries.set(lineName, list);
    });

    const weekToggles =
      rawConfig?.sundayTogglesByWeek?.[wk.id] || {};

    perLineEntries.forEach((fgList, lineName) => {
      const sundayEnabled = Boolean(weekToggles[lineName]);
      const dayInfo = getWeekWorkingDaysInfo(wk, sundayEnabled);
      const workingDaysCount = dayInfo.workingDaysCount;
      const availableShifts = round2(workingDaysCount * shiftsPerDay);
      const availableHours = round2(availableShifts * hoursPerShift);

      const plannedUnits = fgList.reduce((s, f) => s + f.plannedQty, 0);
      const exactRequiredHours = fgList.reduce((s, f) => {
        if (f.effectiveOutputPerHr > 0 && f.plannedQty > 0) {
          return s + f.plannedQty / f.effectiveOutputPerHr;
        }
        return s;
      }, 0);
      const exactRequiredShifts =
        hoursPerShift > 0 ? exactRequiredHours / hoursPerShift : 0;
      const requiredHours = round2(exactRequiredHours);
      const requiredShifts = round2(exactRequiredShifts);
      const requiredShiftsPerDay =
        workingDaysCount > 0
          ? round2(exactRequiredShifts / workingDaysCount)
          : exactRequiredShifts > 0
          ? round2(Math.max(exactRequiredShifts, criticalThresholdShiftsPerDay + 0.01))
          : 0;
      const utilizationPct =
        availableHours > 0
          ? round2((exactRequiredHours / availableHours) * 100)
          : exactRequiredHours > 0
          ? 999
          : 0;
      const hasMissingRate = fgList.some((f) => f.hasMissingRate && f.plannedQty > 0);
      const severity = classifyForecastSeverity(
        requiredShiftsPerDay,
        warningShiftsPerDay,
        criticalThresholdShiftsPerDay,
        hasMissingRate && plannedUnits > 0
      );

      const topFGs = [...fgList]
        .sort((a, b) => b.requiredHours - a.requiredHours || b.plannedQty - a.plannedQty)
        .slice(0, 3);

      cells.push({
        line: lineName,
        miniFactory: miniFactoryByLine.get(lineName) || 'Pumps_Division',
        weekId: wk.id,
        month: wk.month,
        weekNo: wk.weekNo,
        weekLabel: wk.weekLabel,
        startDate: wk.startDate,
        endDate: wk.endDate,
        sundayEnabled,
        workingDaysCount,
        hoursPerShift,
        shiftsPerDay,
        plannedUnits,
        requiredHours,
        availableHours,
        requiredShifts,
        availableShifts,
        requiredShiftsPerDay,
        utilizationPct,
        severity,
        hasMissingRate,
        topFGs,
      });
    });
  });

  const severityOrder: Record<CapacityForecastSeverity, number> = {
    CRITICAL: 0,
    WARNING: 1,
    OK: 2,
  };

  const alerts = cells
    .filter((c) => c.severity !== 'OK')
    .sort((a, b) => {
      const sevCmp = severityOrder[a.severity] - severityOrder[b.severity];
      if (sevCmp !== 0) return sevCmp;
      const dateCmp = (a.startDate || '').localeCompare(b.startDate || '');
      if (dateCmp !== 0) return dateCmp;
      return b.requiredShiftsPerDay - a.requiredShiftsPerDay;
    });

  return {
    anchorWeek,
    upcomingWeeks,
    warningThresholdShiftsPerDay: warningShiftsPerDay,
    criticalThresholdShiftsPerDay,
    cells,
    alerts,
    criticalAlertsCount: alerts.filter((a) => a.severity === 'CRITICAL').length,
    warningAlertsCount: alerts.filter((a) => a.severity === 'WARNING').length,
    flaggedLinesCount: new Set(alerts.map((a) => a.line)).size,
  };
}

