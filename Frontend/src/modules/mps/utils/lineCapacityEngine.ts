import {
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  LineCapacityConfigState,
  LineCapacityDailySlot,
  LineCapacityFGLoadItem,
  LineCapacityMasterItem,
  LineCapacitySummary,
  LineCapacityWeekResult,
  MB51TransactionItem,
  MonthlyPlanItem,
  VendorDeliverySchedule,
  WeekDefinition
} from '../types';
import {
  DEFAULT_LINE_CAPACITY_CONFIG,
  round2,
  normalizeCapacityLineName,
  normalizeMiniFactoryName,
  canonicalMiniFactoryKey,
  formatMiniFactoryLabel,
  extractUniqueMiniFactories,
  matchesMiniFactoryFilter,
  resolveEfficiencyRatio,
  getWeekWorkingDaysInfo,
  classifyCapacityCriticality,
  isDateWithinWeek,
  computeFGMaterialDelay,
  MaterialDelayResult
} from './lineCapacityHelpers';

export {
  DEFAULT_LINE_CAPACITY_CONFIG,
  normalizeCapacityLineName,
  normalizeMiniFactoryName,
  canonicalMiniFactoryKey,
  formatMiniFactoryLabel,
  extractUniqueMiniFactories,
  matchesMiniFactoryFilter,
  resolveEfficiencyRatio,
  getWeekWorkingDaysInfo,
  classifyCapacityCriticality
};

export interface ComputeLineCapacityParams {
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
  mb51List?: MB51TransactionItem[];
  cockpitItems?: FGWeekProductionCockpitItem[];
  vendorDeliverySchedules?: VendorDeliverySchedule[];
  config?: Partial<LineCapacityConfigState>;
  includePriorBacklog?: boolean;
}

export function computeLineCapacitySummaries(
  params: ComputeLineCapacityParams
): LineCapacityWeekResult {
  const {
    selectedMonth,
    selectedWeekId,
    weeks,
    monthlyPlans,
    capacityMasters,
    fgHeaders = [],
    mb51List = [],
    cockpitItems = [],
    vendorDeliverySchedules = [],
    config: rawConfig,
    includePriorBacklog = true
  } = params;

  const defaultEfficiency =
    rawConfig?.defaultEfficiency !== undefined && rawConfig.defaultEfficiency > 0
      ? rawConfig.defaultEfficiency > 1
        ? rawConfig.defaultEfficiency / 100
        : rawConfig.defaultEfficiency
      : DEFAULT_LINE_CAPACITY_CONFIG.defaultEfficiency;

  const hoursPerShift =
    rawConfig?.hoursPerShift !== undefined && rawConfig.hoursPerShift > 0
      ? rawConfig.hoursPerShift
      : DEFAULT_LINE_CAPACITY_CONFIG.hoursPerShift;

  const shiftsPerDay =
    rawConfig?.shiftsPerDay !== undefined && rawConfig.shiftsPerDay > 0
      ? rawConfig.shiftsPerDay
      : DEFAULT_LINE_CAPACITY_CONFIG.shiftsPerDay;

  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  const selectedWeek: WeekDefinition =
    monthWeeks.find((w) => w.id === selectedWeekId) ||
    monthWeeks[0] || {
      id: selectedWeekId || `w-${selectedMonth}-01`,
      month: selectedMonth,
      weekNo: 1,
      weekLabel: 'Week 1',
      startDate: `${selectedMonth}-01`,
      endDate: `${selectedMonth}-07`,
      daysCount: 7,
      workingDays: 6
    };

  const sundayToggles =
    rawConfig?.sundayToggles ||
    rawConfig?.sundayTogglesByWeek?.[selectedWeek.id] ||
    {};

  const resolvedConfig: LineCapacityConfigState = {
    defaultEfficiency: round2(defaultEfficiency * 100) / 100,
    defaultEfficiencyPct: round2(defaultEfficiency * 100),
    hoursPerShift,
    shiftsPerDay,
    hoursPerDay: round2(hoursPerShift * shiftsPerDay),
    sundayToggles,
    sundayTogglesByWeek: rawConfig?.sundayTogglesByWeek || {},
    knownLines: rawConfig?.knownLines || [],
    updatedBy: rawConfig?.updatedBy,
    updatedAt: rawConfig?.updatedAt
  };

  const masterByFg = new Map<string, LineCapacityMasterItem>();
  capacityMasters.forEach((m) => masterByFg.set(m.fgCode, m));

  const headerByFg = new Map<string, { fgCode: string; fgDescription?: string; miniFactory?: string; line?: string }>();
  fgHeaders.forEach((h) => headerByFg.set(h.fgCode, h));

  const cockpitByFg = new Map<string, FGWeekProductionCockpitItem>();
  cockpitItems.forEach((ci) => cockpitByFg.set(ci.fgCode, ci));

  const priorWeeks = monthWeeks.filter((w) => w.weekNo < selectedWeek.weekNo);
  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);

  const planByFg = new Map<string, MonthlyPlanItem>();
  monthPlans.forEach((p) => planByFg.set(p.fgCode, p));

  const allFgCodes = new Set<string>([
    ...Array.from(planByFg.keys()),
    ...Array.from(masterByFg.keys()),
    ...Array.from(cockpitByFg.keys())
  ]);

  const fgLoadsByLine = new Map<
    string,
    { fgItem: LineCapacityFGLoadItem; explodedBOM: ExplodedBOMComponentSummary[] }[]
  >();
  const miniFactoryByLine = new Map<string, string>();

  allFgCodes.forEach((fgCode) => {
    const plan = planByFg.get(fgCode);
    const master = masterByFg.get(fgCode);
    const header = headerByFg.get(fgCode);
    const cockpitItem = cockpitByFg.get(fgCode);

    const rawLine = master?.line || header?.line || cockpitItem?.line || '';
    const lineName = normalizeCapacityLineName(rawLine);
    const hasMissingHeader = !header && !master?.line;
    const miniFactory =
      lineName === 'Unassigned'
        ? 'Unassigned'
        : normalizeMiniFactoryName(
            master?.miniFactory || header?.miniFactory || cockpitItem?.miniFactory
          );
    if (miniFactory && !miniFactoryByLine.has(lineName)) {
      miniFactoryByLine.set(lineName, miniFactory);
    }

    let planTarget = 0;
    let priorBacklog = 0;
    let grossTarget = 0;
    let actualProd = 0;
    let balanceQty = 0;

    if (cockpitItem) {
      planTarget = Number(cockpitItem.currentWeekPlanTarget || 0);
      priorBacklog = Number(cockpitItem.priorBacklog || 0);
      grossTarget = Number(cockpitItem.totalWeekGrossTarget || planTarget + priorBacklog);
      actualProd = Number(cockpitItem.currentWeekActualProd || 0);
      balanceQty =
        cockpitItem.currentWeekRemainingToBuild !== undefined
          ? Math.max(0, Number(cockpitItem.currentWeekRemainingToBuild))
          : Math.max(0, grossTarget - actualProd);
    } else {
      planTarget = plan ? Number(plan.weeklyBreakdown?.[selectedWeek.id] || 0) : 0;
      if (plan && includePriorBacklog && priorWeeks.length > 0) {
        priorBacklog = priorWeeks.reduce((acc, pw) => {
          const pwTarget = Number(plan.weeklyBreakdown?.[pw.id] || 0);
          const pwActual = mb51List
            .filter(
              (tx) =>
                tx.movementType === '101' &&
                tx.partNumber === fgCode &&
                (tx.weekId === pw.id || isDateWithinWeek(tx.postingDate, pw))
            )
            .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
          return acc + Math.max(0, pwTarget - pwActual);
        }, 0);
      }
      grossTarget = planTarget + priorBacklog;
      actualProd = mb51List
        .filter(
          (tx) =>
            tx.movementType === '101' &&
            tx.partNumber === fgCode &&
            (tx.weekId === selectedWeek.id || isDateWithinWeek(tx.postingDate, selectedWeek))
        )
        .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);
      balanceQty = Math.max(0, grossTarget - actualProd);
    }

    const maxOutputPerHr = master ? Number(master.maxOutputPerHr || 0) : 0;
    const effRatio = resolveEfficiencyRatio(master?.efficiency, defaultEfficiency);
    const effPct = round2(effRatio * 100);
    const effectiveOutputPerHr = round2(maxOutputPerHr * effRatio);
    const hasMissingRate = balanceQty > 0 && effectiveOutputPerHr <= 0;

    const requiredHoursRaw =
      effectiveOutputPerHr > 0 && balanceQty > 0 ? balanceQty / effectiveOutputPerHr : 0;
    const requiredShiftsRaw = hoursPerShift > 0 ? requiredHoursRaw / hoursPerShift : 0;

    const fgItem: LineCapacityFGLoadItem = {
      fgCode,
      fgDescription:
        cockpitItem?.fgDescription ||
        plan?.fgDescription ||
        master?.fgDescription ||
        header?.fgDescription ||
        fgCode,
      customerName: cockpitItem?.customerName || plan?.customerName,
      miniFactory,
      line: lineName,
      planTarget,
      priorBacklog,
      grossTarget,
      actualProd,
      balanceQty,
      maxOutputPerHr,
      efficiencyPct: effPct,
      effectiveOutputPerHr,
      requiredHours: round2(requiredHoursRaw),
      requiredShifts: round2(requiredShiftsRaw),
      hasMissingRate,
      hasMissingHeader,
      materialLostDays: 0
    };

    const existingList = fgLoadsByLine.get(lineName) || [];
    existingList.push({ fgItem, explodedBOM: cockpitItem?.explodedBOM || [] });
    fgLoadsByLine.set(lineName, existingList);
  });

  const sortedLineNames = Array.from(fgLoadsByLine.keys()).sort((a, b) => {
    if (a === 'Unassigned') return 1;
    if (b === 'Unassigned') return -1;
    return a.localeCompare(b, undefined, { numeric: true });
  });

  const lines: LineCapacitySummary[] = sortedLineNames.map((lineName) => {
    const entries = (fgLoadsByLine.get(lineName) || []).sort((a, b) =>
      a.fgItem.fgCode.localeCompare(b.fgItem.fgCode)
    );
    const sundayEnabled = Boolean(sundayToggles[lineName]);
    const dayInfo = getWeekWorkingDaysInfo(selectedWeek, sundayEnabled);
    const workingDates = dayInfo.slots.filter((s) => s.isWorkingDay).map((s) => s.date);

    let lineWorstDelay: MaterialDelayResult = { lostDays: 0, lostDates: new Set<string>() };
    const fgItems: LineCapacityFGLoadItem[] = entries.map(({ fgItem, explodedBOM }) => {
      const delay = computeFGMaterialDelay(
        explodedBOM,
        fgItem.balanceQty,
        selectedWeek,
        workingDates,
        vendorDeliverySchedules
      );
      if (delay.lostDays > lineWorstDelay.lostDays) {
        lineWorstDelay = delay;
      }
      return {
        ...fgItem,
        materialLostDays: delay.lostDays,
        bottleneckComponentCode: delay.bottleneckCode,
        bottleneckComponentDesc: delay.bottleneckDesc,
        materialReadyDate: delay.readyDate
      };
    });

    const scheduledWorkingDaysCount = dayInfo.workingDaysCount;
    const materialLostDays = Math.min(scheduledWorkingDaysCount, lineWorstDelay.lostDays);
    const effectiveWorkingDaysCount = Math.max(0, scheduledWorkingDaysCount - materialLostDays);

    const availableShifts = round2(effectiveWorkingDaysCount * shiftsPerDay);
    const availableHours = round2(availableShifts * hoursPerShift);

    const totalPlanTarget = fgItems.reduce((s, item) => s + item.planTarget, 0);
    const totalPriorBacklog = fgItems.reduce((s, item) => s + item.priorBacklog, 0);
    const totalGrossTarget = fgItems.reduce((s, item) => s + item.grossTarget, 0);
    const totalActualProd = fgItems.reduce((s, item) => s + item.actualProd, 0);
    const totalBalanceQty = fgItems.reduce((s, item) => s + item.balanceQty, 0);

    const exactRequiredHours = fgItems.reduce((s, item) => {
      if (item.effectiveOutputPerHr > 0 && item.balanceQty > 0) {
        return s + item.balanceQty / item.effectiveOutputPerHr;
      }
      return s;
    }, 0);
    const exactRequiredShifts = hoursPerShift > 0 ? exactRequiredHours / hoursPerShift : 0;

    const totalRequiredHours = round2(exactRequiredHours);
    const totalRequiredShifts = round2(exactRequiredShifts);
    const requiredShiftsPerDay =
      effectiveWorkingDaysCount > 0
        ? round2(exactRequiredShifts / effectiveWorkingDaysCount)
        : exactRequiredShifts > 0
        ? round2(Math.max(exactRequiredShifts, shiftsPerDay + 0.01))
        : 0;

    const spareHours = round2(availableHours - exactRequiredHours);
    const spareShifts = round2(availableShifts - exactRequiredShifts);
    const utilizationPct =
      availableHours > 0
        ? round2((exactRequiredHours / availableHours) * 100)
        : exactRequiredHours > 0
        ? 999
        : 0;

    const missingCapacityFGs = fgItems.filter((item) => item.hasMissingRate).map((item) => item.fgCode);
    const missingHeaderFGs = fgItems.filter((item) => item.hasMissingHeader).map((item) => item.fgCode);

    const criticality = classifyCapacityCriticality(
      utilizationPct,
      missingCapacityFGs.length > 0,
      totalBalanceQty > 0
    );

    const perWorkingDayHours = effectiveWorkingDaysCount > 0 ? exactRequiredHours / effectiveWorkingDaysCount : 0;
    const perWorkingDayShifts = effectiveWorkingDaysCount > 0 ? exactRequiredShifts / effectiveWorkingDaysCount : 0;
    const dailyAvailHours = round2(shiftsPerDay * hoursPerShift);

    const dailySchedule: LineCapacityDailySlot[] = dayInfo.slots.map((slot) => {
      const isLostToMaterial = slot.isWorkingDay && lineWorstDelay.lostDates.has(slot.date);
      const isProductiveDay = slot.isWorkingDay && !isLostToMaterial;
      const allocHours = isProductiveDay ? round2(perWorkingDayHours) : 0;
      const allocShifts = isProductiveDay ? round2(perWorkingDayShifts) : 0;
      const availShiftsToday = isProductiveDay ? shiftsPerDay : 0;
      const availHoursToday = isProductiveDay ? dailyAvailHours : 0;
      const dayUtil = availHoursToday > 0 ? round2((allocHours / availHoursToday) * 100) : 0;

      return {
        date: slot.date,
        dayOfWeek: slot.dayOfWeek,
        isSunday: slot.isSunday,
        isWorkingDay: isProductiveDay,
        allocatedHours: allocHours,
        allocatedShifts: allocShifts,
        availableShifts: availShiftsToday,
        availableHours: availHoursToday,
        utilizationPct: dayUtil
      };
    });

    return {
      line: lineName,
      miniFactory: miniFactoryByLine.get(lineName) || 'Unassigned',
      weekId: selectedWeek.id,
      weekNo: selectedWeek.weekNo,
      weekLabel: selectedWeek.weekLabel,
      sundayEnabled,
      totalCalendarDays: dayInfo.totalCalendarDays,
      sundaysCount: dayInfo.sundaysCount,
      scheduledWorkingDaysCount,
      materialLostDays,
      workingDaysCount: effectiveWorkingDaysCount,
      materialBottleneckCode: lineWorstDelay.bottleneckCode,
      materialBottleneckDesc: lineWorstDelay.bottleneckDesc,
      materialReadyDate: lineWorstDelay.readyDate,
      hoursPerShift,
      shiftsPerDay,
      availableHours,
      availableShifts,
      totalPlanTarget,
      totalPriorBacklog,
      totalGrossTarget,
      totalActualProd,
      totalBalanceQty,
      totalRequiredHours,
      totalRequiredShifts,
      requiredShiftsPerDay,
      spareHours,
      spareShifts,
      utilizationPct,
      criticality,
      missingCapacityFGs,
      missingHeaderFGs,
      fgItems,
      dailySchedule
    };
  });

  const totalGrossTarget = lines.reduce((s, l) => s + l.totalBalanceQty, 0);
  const totalRequiredHours = round2(lines.reduce((s, l) => s + l.totalRequiredHours, 0));
  const totalAvailableHours = round2(lines.reduce((s, l) => s + l.availableHours, 0));
  const totalRequiredShifts = round2(lines.reduce((s, l) => s + l.totalRequiredShifts, 0));
  const totalAvailableShifts = round2(lines.reduce((s, l) => s + l.availableShifts, 0));

  return {
    month: selectedMonth,
    week: selectedWeek,
    hasDefinedWeeks: monthWeeks.length > 0,
    capacityMasterCount: capacityMasters.length,
    config: resolvedConfig,
    lines,
    totals: {
      totalLines: lines.length,
      totalGrossTarget,
      totalRequiredHours,
      totalAvailableHours,
      totalRequiredShifts,
      totalAvailableShifts,
      overallUtilizationPct: totalAvailableHours > 0 ? round2((totalRequiredHours / totalAvailableHours) * 100) : 0,
      criticalLinesCount: lines.filter((l) => l.criticality === 'CRITICAL').length,
      mediumLinesCount: lines.filter((l) => l.criticality === 'MEDIUM').length,
      lowLinesCount: lines.filter((l) => l.criticality === 'LOW').length
    }
  };
}
