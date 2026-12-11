import {
  BOMGanttCriticalPathInfo,
  BOMGanttDaySimulation,
  ExplodedBOMComponentSummary,
  StockReportItem,
  VendorDeliverySchedule
} from '../types';
import { normalizeToISODate } from './mb52LockEngine';

export function getDatesInRange(startDateStr: string, endDateStr: string): string[] {
  const dates: string[] = [];
  try {
    const curr = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T00:00:00');

    let count = 0;
    while (curr <= end && count < 120) {
      const yyyy = curr.getFullYear();
      const mm = String(curr.getMonth() + 1).padStart(2, '0');
      const dd = String(curr.getDate()).padStart(2, '0');
      dates.push(`${yyyy}-${mm}-${dd}`);
      curr.setDate(curr.getDate() + 1);
      count++;
    }
  } catch (e) {
    console.error('Failed to generate date range:', e);
  }
  return dates;
}

export function formatGanttDate(dateStr: string): { label: string; weekday: string; full: string } {
  try {
    const d = new Date(dateStr + 'T00:00:00');
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const dayName = weekdays[d.getDay()] || '';
    const monthName = months[d.getMonth()] || '';
    const dayNum = String(d.getDate()).padStart(2, '0');

    return {
      label: `${dayNum} ${monthName}`,
      weekday: dayName,
      full: `${dayName}, ${dayNum} ${monthName}`
    };
  } catch {
    return {
      label: dateStr.slice(5),
      weekday: '',
      full: dateStr
    };
  }
}

export function buildPartStockSnapshotsByDate(
  partNumber: string,
  stockList?: StockReportItem[],
  fallbackDate?: string,
  fallbackStock?: number
): Map<string, number> {
  const snapshotMap = new Map<string, number>();

  if (stockList && stockList.length > 0) {
    const activeRecords = stockList.filter(
      (s) => s.partNumber === partNumber && !s.isPreviousUpload
    );
    const recordsToUse =
      activeRecords.length > 0
        ? activeRecords
        : stockList.filter((s) => s.partNumber === partNumber);

    recordsToUse.forEach((rec) => {
      const rawDate = rec.stockDate || rec.uploadDate || rec.lastUpdated || fallbackDate;
      const isoDate = normalizeToISODate(rawDate);
      if (isoDate) {
        const qty = (Number(rec.unrestrictedStock) || 0) + (Number(rec.inQualityInsp) || 0);
        snapshotMap.set(isoDate, (snapshotMap.get(isoDate) || 0) + qty);
      }
    });
  }

  if (snapshotMap.size === 0 && fallbackDate && fallbackStock !== undefined) {
    const isoFallback = normalizeToISODate(fallbackDate);
    if (isoFallback) {
      snapshotMap.set(isoFallback, fallbackStock);
    }
  }

  return snapshotMap;
}

export function evaluateGanttArrivalAndCriticalPath(params: {
  comp: ExplodedBOMComponentSummary;
  activeDays: BOMGanttDaySimulation[];
  weekOpeningStock: number;
  totalPeriodRequirement: number;
  firstStockoutDate?: string;
  stockoutDaysCount: number;
  isFeasible: boolean;
  dailyFgTarget: number;
  dailyCompReq: number;
  targetStartDate: string;
  targetEndDate: string;
  schedulesToUse: VendorDeliverySchedule[];
}): {
  criticalPath: BOMGanttCriticalPathInfo;
  arrivalEvaluation: {
    primaryArrivalDate?: string;
    primaryArrivalQty?: number;
    arrivalStatus: 'ON_TIME_SAFE' | 'ARRIVES_AFTER_STOCKOUT' | 'INSUFFICIENT_QTY' | 'NO_SCHEDULE';
    message: string;
    stockoutDate?: string;
    daysDelayed?: number;
  };
} {
  const {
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
  } = params;

  const weekDeliveries = schedulesToUse.filter(
    (s) => s.expectedDeliveryDate >= targetStartDate && s.expectedDeliveryDate <= targetEndDate
  );
  const primaryDelivery = weekDeliveries[0] || schedulesToUse[0];
  let arrivalStatus: 'ON_TIME_SAFE' | 'ARRIVES_AFTER_STOCKOUT' | 'INSUFFICIENT_QTY' | 'NO_SCHEDULE' = 'ON_TIME_SAFE';
  let message = '';
  let daysDelayed: number | undefined = undefined;

  if (weekDeliveries.length === 0) {
    if (weekOpeningStock >= totalPeriodRequirement) {
      arrivalStatus = 'ON_TIME_SAFE';
      message = `Opening stock (${weekOpeningStock.toLocaleString()} ${comp.uom}) is sufficient for all active days. No delivery required.`;
    } else {
      arrivalStatus = 'NO_SCHEDULE';
      message = `🚨 CRITICAL: No vendor PO schedule exists! Stock runs out on ${formatGanttDate(firstStockoutDate || targetStartDate).full}. Line halts for ${stockoutDaysCount} days.`;
    }
  } else {
    const totalPromised = weekDeliveries.reduce((sum, s) => sum + s.promisedQty, 0);
    const netDeficit = totalPeriodRequirement - weekOpeningStock;

    if (isFeasible) {
      arrivalStatus = 'ON_TIME_SAFE';
      const dates = weekDeliveries.map((s) => formatGanttDate(s.expectedDeliveryDate).label).join(', ');
      message = `✅ ON TRACK & FEASIBLE: Expected arrival on [${dates}] (+${totalPromised.toLocaleString()} ${comp.uom}) arrives in time before stockout. Daily production of ${dailyFgTarget.toLocaleString()} FGs/day is fully protected.`;
    } else if (primaryDelivery && firstStockoutDate) {
      const stockoutD = new Date(firstStockoutDate + 'T00:00:00');
      const arrivalD = new Date(primaryDelivery.expectedDeliveryDate + 'T00:00:00');
      const diffDays = Math.round((arrivalD.getTime() - stockoutD.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        daysDelayed = diffDays;
        arrivalStatus = 'ARRIVES_AFTER_STOCKOUT';
        message = `❌ CRITICAL ARRIVAL DELAY: Stock runs out on ${formatGanttDate(firstStockoutDate).full}, but vendor delivery is scheduled on ${formatGanttDate(primaryDelivery.expectedDeliveryDate).full} (${diffDays} days LATE). Line will halt between ${formatGanttDate(firstStockoutDate).label} and ${formatGanttDate(primaryDelivery.expectedDeliveryDate).label}!`;
      } else if (totalPromised < netDeficit) {
        arrivalStatus = 'INSUFFICIENT_QTY';
        message = `❌ CRITICAL INSUFFICIENT BATCH: Vendor promised ${totalPromised.toLocaleString()} ${comp.uom}, but line requires ${netDeficit.toLocaleString()} ${comp.uom}. Deficit of ${(netDeficit - totalPromised).toLocaleString()} ${comp.uom} causes line stoppage on ${formatGanttDate(firstStockoutDate).full}.`;
      } else {
        arrivalStatus = 'ARRIVES_AFTER_STOCKOUT';
        message = `❌ CRITICAL TIMING GAP: Delivery on ${formatGanttDate(primaryDelivery.expectedDeliveryDate).full} cannot prevent stockout on ${formatGanttDate(firstStockoutDate).full}. Need expedited arrival by ${formatGanttDate(firstStockoutDate).label}.`;
      }
    } else {
      arrivalStatus = 'INSUFFICIENT_QTY';
      message = `❌ CRITICAL: Inward deliveries do not meet daily production requirements. Stockout occurs on ${formatGanttDate(firstStockoutDate || targetStartDate).full}.`;
    }
  }

  const minEndingStock = activeDays.length > 0 ? Math.min(...activeDays.map((d) => d.endingStock)) : weekOpeningStock;
  const criticalStockoutDates = activeDays.filter((d) => d.isStockout).map((d) => d.date);
  const gatingDeliveryDates = activeDays.filter((d) => d.totalInwardToday > 0).map((d) => d.date);

  let slackDays = 0;
  let isCriticalPath = false;
  let delayInFgDays = 0;
  let impactOnFinalDelivery = '';
  let criticalChainSummary = '';

  if (stockoutDaysCount > 0) {
    isCriticalPath = true;
    slackDays = -stockoutDaysCount;
    delayInFgDays = stockoutDaysCount;
    impactOnFinalDelivery = `Directly halts assembly on ${formatGanttDate(firstStockoutDate || targetStartDate).label}, delaying FG delivery by ${stockoutDaysCount} day(s).`;
    criticalChainSummary = `Vendor Delivery ${primaryDelivery?.expectedDeliveryDate ? formatGanttDate(primaryDelivery.expectedDeliveryDate).label : 'Pending'} ➔ Stockout on ${formatGanttDate(firstStockoutDate || targetStartDate).label} ➔ FG Delivery delayed by ${stockoutDaysCount}d`;
  } else {
    slackDays = dailyCompReq > 0 ? Math.floor(Math.max(0, minEndingStock) / dailyCompReq) : 5;
    if (slackDays <= 1) {
      isCriticalPath = true;
      delayInFgDays = 0;
      impactOnFinalDelivery = `Zero/low float (${slackDays} day buffer). Any vendor delay will immediately delay final FG dispatch.`;
      criticalChainSummary = `Tight buffer (${slackDays}d) ➔ Critical Path Watch`;
    } else {
      isCriticalPath = false;
      delayInFgDays = 0;
      impactOnFinalDelivery = `Non-critical float: +${slackDays} day(s) buffer available before FG delivery is impacted.`;
      criticalChainSummary = `Safe float (+${slackDays}d buffer)`;
    }
  }

  return {
    criticalPath: {
      isCriticalPath,
      slackDays,
      criticalDays: criticalStockoutDates,
      gatingDeliveryDates,
      impactOnFinalDelivery,
      delayInFgDays,
      recommendedExpediteDate: firstStockoutDate,
      criticalChainSummary
    },
    arrivalEvaluation: {
      primaryArrivalDate: primaryDelivery?.expectedDeliveryDate,
      primaryArrivalQty: primaryDelivery?.promisedQty,
      arrivalStatus,
      message,
      stockoutDate: firstStockoutDate,
      daysDelayed
    }
  };
}
