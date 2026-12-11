import {
  ExplodedBOMComponentSummary,
  WeekDefinition,
  VendorDeliverySchedule,
  BOMGanttDaySimulation,
  BOMGanttTimelineResult,
  BOMGanttDayDelivery,
  BOMGanttDayStatus,
  StockReportItem
} from '../types';
import { normalizeToISODate } from './mb52LockEngine';
import { todayISO } from './dateContext';
import {
  getDatesInRange,
  formatGanttDate,
  buildPartStockSnapshotsByDate,
  evaluateGanttArrivalAndCriticalPath
} from './bomGanttHelpers';

export { getDatesInRange, formatGanttDate, buildPartStockSnapshotsByDate };

/**
 * Core Gantt Simulation Engine:
 * Simulates day-by-day inventory consumption vs expected vendor arrival dates across the entire month.
 */
export function simulateBOMComponentDailyTimeline(
  comp: ExplodedBOMComponentSummary,
  fgCode: string,
  fgDescription: string,
  fgTotalGrossTarget: number,
  week: WeekDefinition,
  activeDeliverySchedules: VendorDeliverySchedule[],
  options?: {
    customInitialStock?: number;
    effectiveStockDate?: string;
    simulatedDeliveries?: VendorDeliverySchedule[];
    horizonDays?: number;
    nonWorkingDays?: string[];
    stockList?: StockReportItem[];
    monthWeeks?: WeekDefinition[];
    weekGrossTargets?: Record<string, number>;
  }
): BOMGanttTimelineResult {
  const initialStock =
    options?.customInitialStock !== undefined
      ? options.customInitialStock
      : comp.currentStock;

  const safetyStock = comp.safetyStock || 0;
  const bomQty = comp.bomQty || 1;
  const nonWorking = options?.nonWorkingDays || ['Sun'];

  const rawStockDate = options?.effectiveStockDate || comp.stockDate || comp.uploadDate;
  const effectiveStockDate = rawStockDate ? normalizeToISODate(rawStockDate) : undefined;

  const targetStartDate = week.startDate || todayISO();
  let targetEndDate = week.endDate;
  if (!targetEndDate) {
    const s = new Date(targetStartDate + 'T00:00:00');
    s.setDate(s.getDate() + 6);
    targetEndDate = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(s.getDate()).padStart(2, '0')}`;
  }

  if (options?.horizonDays && options.horizonDays > week.daysCount) {
    const s = new Date(targetStartDate + 'T00:00:00');
    s.setDate(s.getDate() + options.horizonDays - 1);
    const yyyy = s.getFullYear();
    const mm = String(s.getMonth() + 1).padStart(2, '0');
    const dd = String(s.getDate()).padStart(2, '0');
    targetEndDate = `${yyyy}-${mm}-${dd}`;
  }

  let allMonthWeeks: WeekDefinition[] = [];
  if (options?.monthWeeks && options.monthWeeks.length > 0) {
    allMonthWeeks = [...options.monthWeeks].sort((a, b) => a.weekNo - b.weekNo);
  } else if (comp.weekDetails && comp.weekDetails.some((wd) => wd.startDate && wd.endDate)) {
    allMonthWeeks = comp.weekDetails
      .filter((wd) => wd.startDate && wd.endDate)
      .map((wd) => ({
        id: wd.weekId,
        month: week.month,
        weekNo: wd.weekNo,
        weekLabel: wd.weekLabel,
        startDate: wd.startDate!,
        endDate: wd.endDate!,
        daysCount: wd.daysCount || 7,
        workingDays: wd.workingDays || 6
      }))
      .sort((a, b) => a.weekNo - b.weekNo);
  }

  if (allMonthWeeks.length === 0) {
    allMonthWeeks = [week];
  }

  const weekDailyRates = new Map<string, { dailyFgTarget: number; dailyCompReq: number; startDate: string; endDate: string }>();

  allMonthWeeks.forEach((w) => {
    const wDates = getDatesInRange(w.startDate, w.endDate);
    const wWorkingDates = wDates.filter((d) => !nonWorking.includes(formatGanttDate(d).weekday));
    const wEffectiveWorkingDays = wWorkingDates.length > 0 ? wWorkingDates.length : (wDates.length || 7);

    let wFgGrossTarget = fgTotalGrossTarget;
    if (w.id === week.id || w.weekNo === week.weekNo) {
      wFgGrossTarget = fgTotalGrossTarget;
    } else if (options?.weekGrossTargets && options.weekGrossTargets[w.id] !== undefined) {
      wFgGrossTarget = options.weekGrossTargets[w.id];
    } else if (comp.weekDetails) {
      const wd = comp.weekDetails.find((item) => item.weekId === w.id || item.weekNo === w.weekNo);
      if (wd) {
        wFgGrossTarget = wd.fgGrossTarget !== undefined ? wd.fgGrossTarget : bomQty > 0 ? Math.round(wd.grossRequired / bomQty) : wFgGrossTarget;
      }
    }

    const wDailyFg = wEffectiveWorkingDays > 0 ? Math.ceil(wFgGrossTarget / wEffectiveWorkingDays) : 0;
    const wDailyComp = Math.round(wDailyFg * bomQty);

    weekDailyRates.set(w.id, {
      dailyFgTarget: wDailyFg,
      dailyCompReq: wDailyComp,
      startDate: w.startDate,
      endDate: w.endDate
    });
  });

  const selectedWeekRate = weekDailyRates.get(week.id);
  const dailyFgTarget = selectedWeekRate ? selectedWeekRate.dailyFgTarget : 0;
  const dailyCompReq = selectedWeekRate ? selectedWeekRate.dailyCompReq : 0;

  const snapshotMap = buildPartStockSnapshotsByDate(
    comp.componentCode,
    options?.stockList,
    effectiveStockDate || targetStartDate,
    initialStock
  );

  const firstMonthWeekStart = allMonthWeeks[0]?.startDate || targetStartDate;
  const lastMonthWeekEnd = allMonthWeeks[allMonthWeeks.length - 1]?.endDate || targetEndDate;
  const fullSimStartDate = targetStartDate < firstMonthWeekStart ? targetStartDate : firstMonthWeekStart;
  const fullSimEndDate = targetEndDate > lastMonthWeekEnd ? targetEndDate : lastMonthWeekEnd;

  const snapshotDatesAsc = Array.from(snapshotMap.keys()).sort();
  const snapshotsUpToTargetEnd = snapshotDatesAsc.filter((d) => d <= targetEndDate);
  const activeBaselineDate =
    snapshotsUpToTargetEnd.length > 0
      ? snapshotsUpToTargetEnd[snapshotsUpToTargetEnd.length - 1]
      : undefined;

  let effectiveAnchorDate = activeBaselineDate;
  if (activeBaselineDate && activeBaselineDate < fullSimStartDate) {
    snapshotMap.set(fullSimStartDate, snapshotMap.get(activeBaselineDate)!);
    effectiveAnchorDate = fullSimStartDate;
  }

  const allSimDates = getDatesInRange(fullSimStartDate, fullSimEndDate);
  const schedulesToUse =
    options?.simulatedDeliveries ||
    activeDeliverySchedules.filter(
      (s) => s.componentCode === comp.componentCode && s.deliveryStatus !== 'CANCELLED'
    );

  let rollingStock = 0;
  let hasStockTakenEffect = false;

  const fullDaySimulations: BOMGanttDaySimulation[] = allSimDates.map((dateStr, idx) => {
    const { label, weekday } = formatGanttDate(dateStr);
    const isWorking = !nonWorking.includes(weekday);

    const matchingWeek = allMonthWeeks.find((w) => dateStr >= w.startDate && dateStr <= w.endDate) || week;
    const rateForDay = weekDailyRates.get(matchingWeek.id) || {
      dailyFgTarget,
      dailyCompReq,
      startDate: week.startDate,
      endDate: week.endDate
    };

    const dayFgPlan = isWorking ? rateForDay.dailyFgTarget : 0;
    const dayReq = isWorking ? rateForDay.dailyCompReq : 0;

    const snapshotToday =
      effectiveAnchorDate && dateStr >= effectiveAnchorDate
        ? snapshotMap.get(dateStr)
        : undefined;

    const arrivingDeliveries = schedulesToUse.filter((s) => s.expectedDeliveryDate === dateStr);
    const dayDeliveries: BOMGanttDayDelivery[] = arrivingDeliveries.map((s) => ({
      scheduleId: s.id,
      poNumber: s.poNumber || 'PO-PENDING',
      vendorName: s.vendorName,
      vendorCode: s.vendorCode,
      buyerName: s.buyerName,
      qty: s.promisedQty,
      deliveryStatus: s.deliveryStatus,
      notes: s.notes
    }));

    const totalInwardToday = dayDeliveries.reduce((sum, d) => sum + d.qty, 0);

    let startingStock = 0;
    let stockAfterInward = 0;
    let endingStock = 0;
    let isFrozen = false;
    let isEffectiveDate = false;
    let status: BOMGanttDayStatus = 'SAFE';
    let isStockout = false;
    let deficitToday = 0;
    let productionCapacityPct = 100;
    let supportedFgUnitsToday = dayFgPlan;

    if (!effectiveAnchorDate || dateStr < effectiveAnchorDate) {
      isFrozen = true;
    } else if (snapshotToday !== undefined) {
      startingStock = snapshotToday;
      hasStockTakenEffect = true;
      isEffectiveDate = dateStr === activeBaselineDate || snapshotMap.has(dateStr);
    } else if (hasStockTakenEffect) {
      startingStock = rollingStock;
      isEffectiveDate = false;
    } else {
      isFrozen = true;
    }

    if (isFrozen) {
      startingStock = 0;
      stockAfterInward = totalInwardToday;
      endingStock = 0;
      status = 'FROZEN';
      isStockout = false;
      deficitToday = 0;
      productionCapacityPct = 0;
      supportedFgUnitsToday = 0;
    } else {
      stockAfterInward = startingStock + totalInwardToday;
      endingStock = stockAfterInward - dayReq;
      rollingStock = endingStock;

      deficitToday = endingStock < 0 ? Math.abs(endingStock) : 0;
      isStockout = endingStock < 0;

      if (isStockout) {
        status = 'CRITICAL_STOPPAGE';
      } else if (endingStock < safetyStock && safetyStock > 0) {
        status = 'WARNING';
      } else {
        status = 'SAFE';
      }

      if (dayReq > 0) {
        if (stockAfterInward <= 0) {
          productionCapacityPct = 0;
          supportedFgUnitsToday = 0;
        } else if (stockAfterInward < dayReq) {
          supportedFgUnitsToday = Math.floor(stockAfterInward / (bomQty || 1));
          productionCapacityPct = Math.round((stockAfterInward / dayReq) * 100);
        }
      }
    }

    return {
      date: dateStr,
      dayLabel: label,
      dayOfWeek: weekday,
      dayIndex: idx,
      isWorkingDay: isWorking,
      dailyFgPlan: dayFgPlan,
      dailyReq: dayReq,
      openingStock: startingStock,
      startingStock,
      inwardDeliveries: dayDeliveries,
      totalInwardToday,
      stockAfterInward,
      endingStock,
      deficitToday,
      isStockout,
      status,
      productionCapacityPct,
      supportedFgUnitsToday,
      isFrozen,
      isEffectiveStockDate: isEffectiveDate
    };
  });

  const daySimulations = fullDaySimulations
    .filter((d) => d.date >= targetStartDate && d.date <= targetEndDate)
    .map((d, idx) => ({ ...d, dayIndex: idx }));

  const activeDays = daySimulations.filter((d) => !d.isFrozen);
  const weekOpeningStock = activeDays.length > 0 ? activeDays[0].openingStock : initialStock;
  const totalPeriodRequirement = activeDays.reduce((sum, d) => sum + d.dailyReq, 0);
  const totalInwardScheduled = activeDays.reduce((sum, d) => sum + d.totalInwardToday, 0);
  const stockoutDays = activeDays.filter((d) => d.isStockout);
  const stockoutDaysCount = stockoutDays.length;
  const firstStockoutDate = stockoutDays[0]?.date;
  const isFeasible = stockoutDaysCount === 0;

  const { criticalPath, arrivalEvaluation } = evaluateGanttArrivalAndCriticalPath({
    comp,
    activeDays,
    weekOpeningStock,
    totalPeriodRequirement,
    firstStockoutDate,
    stockoutDaysCount,
    isFeasible,
    dailyFgTarget,
    dailyCompReq,
    targetStartDate,
    targetEndDate,
    schedulesToUse
  });

  return {
    componentCode: comp.componentCode,
    componentDescription: comp.componentDescription,
    fgCode,
    fgDescription,
    uom: comp.uom,
    bomQty,
    initialStock: weekOpeningStock,
    safetyStock,
    totalPeriodRequirement,
    totalInwardScheduled,
    days: daySimulations,
    isFeasible,
    firstStockoutDate,
    stockoutDaysCount,
    criticalPath,
    arrivalEvaluation
  };
}
