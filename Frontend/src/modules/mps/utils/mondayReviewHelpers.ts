import {
  BOMItem,
  ExplodedBOMComponentSummary,
  ExplodedBOMWeekDetail,
  FGPlanFreezeItem,
  MB51TransactionItem,
  MonthlyPlanItem,
  StockReportItem,
  VendorBuyerItem,
  VendorDeliverySchedule,
  WeekDefinition
} from '../types';
import { isDateInWeek } from './weeklyMrpEngine';
import { getEffectiveStockSnapshot } from './mb52LockEngine';
import { simulateBOMComponentDailyTimeline } from './bomGanttEngine';

export function getPreviousMonthString(currentMonth: string): string {
  const [year, month] = currentMonth.split('-').map(Number);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  const prevMonth = month - 1;
  return `${year}-${prevMonth < 10 ? '0' : ''}${prevMonth}`;
}

export function precomputeCockpitMaps(params: {
  selectedMonth: string;
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  priorWeeks: WeekDefinition[];
  monthPlans: MonthlyPlanItem[];
  boms: BOMItem[];
  mb51List: MB51TransactionItem[];
  planFreezeList: FGPlanFreezeItem[];
}) {
  const {
    selectedMonth,
    selectedWeek,
    monthWeeks,
    priorWeeks,
    monthPlans,
    boms,
    mb51List,
    planFreezeList
  } = params;

  const fgGrossTargetMap = new Map<string, { planTarget: number; priorBacklog: number; grossTarget: number }>();
  const fgAllWeeksGrossTargetsMap = new Map<string, Record<string, number>>();

  monthPlans.forEach((plan) => {
    const perWeekGrossTargets: Record<string, number> = {};

    monthWeeks.forEach((w) => {
      const priorWeeksBeforeW = monthWeeks.filter((pw) => pw.weekNo < w.weekNo);
      const backlogBeforeW = priorWeeksBeforeW.reduce((sum, pw) => {
        const pTarget = plan.weeklyBreakdown[pw.id] || 0;
        const actualProd = mb51List
          .filter((tx) => {
            const isMvt101 = tx.movementType === '101';
            const isThisFG = tx.partNumber === plan.fgCode;
            const matchesWeek = tx.weekId === pw.id || isDateInWeek(tx.postingDate, pw);
            return isMvt101 && isThisFG && matchesWeek;
          })
          .reduce((s, tx) => s + tx.quantity, 0);
        return sum + Math.max(0, pTarget - actualProd);
      }, 0);

      perWeekGrossTargets[w.id] = (plan.weeklyBreakdown[w.id] || 0) + backlogBeforeW;
    });

    fgAllWeeksGrossTargetsMap.set(plan.fgCode, perWeekGrossTargets);

    const priorBacklog = priorWeeks.reduce((sum, pw) => {
      const pTarget = plan.weeklyBreakdown[pw.id] || 0;
      const actualProd = mb51List
        .filter((tx) => {
          const isMvt101 = tx.movementType === '101';
          const isThisFG = tx.partNumber === plan.fgCode;
          const matchesWeek = tx.weekId === pw.id || isDateInWeek(tx.postingDate, pw);
          return isMvt101 && isThisFG && matchesWeek;
        })
        .reduce((s, tx) => s + tx.quantity, 0);
      return sum + Math.max(0, pTarget - actualProd);
    }, 0);

    const currentPlanTarget = plan.weeklyBreakdown[selectedWeek.id] || 0;
    fgGrossTargetMap.set(plan.fgCode, {
      planTarget: currentPlanTarget,
      priorBacklog,
      grossTarget: currentPlanTarget + priorBacklog
    });
  });

  const componentReservationMap = new Map<
    string,
    { fgCode: string; fgDescription: string; reservedQty: number }[]
  >();

  monthPlans.forEach((plan) => {
    const freezeRec = planFreezeList.find(
      (f) => f.fgCode === plan.fgCode && (f.weekId ? f.weekId === selectedWeek.id : f.month === selectedMonth)
    );
    if (freezeRec?.status === 'FROZEN') {
      const grossInfo = fgGrossTargetMap.get(plan.fgCode);
      const grossTarget = grossInfo ? grossInfo.grossTarget : 0;
      const fgBOMs = boms.filter((b) => b.fgCode === plan.fgCode);

      fgBOMs.forEach((bom) => {
        const requiredQty = Math.round(grossTarget * bom.qty);
        const existing = componentReservationMap.get(bom.componentCode) || [];
        existing.push({
          fgCode: plan.fgCode,
          fgDescription: plan.fgDescription,
          reservedQty: requiredQty
        });
        componentReservationMap.set(bom.componentCode, existing);
      });
    }
  });

  const componentUsageMap = new Map<
    string,
    { fgCode: string; fgDescription: string; usagePerFG: number }[]
  >();

  boms.forEach((b) => {
    const existing = componentUsageMap.get(b.componentCode) || [];
    if (!existing.some((e) => e.fgCode === b.fgCode)) {
      existing.push({
        fgCode: b.fgCode,
        fgDescription: b.fgDescription,
        usagePerFG: b.qty
      });
      componentUsageMap.set(b.componentCode, existing);
    }
  });

  return { fgAllWeeksGrossTargetsMap, componentReservationMap, componentUsageMap };
}

export function computeExplodedBomComponentSummary(params: {
  bom: BOMItem;
  plan: MonthlyPlanItem;
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  totalWeekGrossTarget: number;
  perWeekGrossTargets: Record<string, number>;
  stockList: StockReportItem[];
  openingStockDate?: string;
  vendorBuyers: VendorBuyerItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  componentUsageMap: Map<string, { fgCode: string; fgDescription: string; usagePerFG: number }[]>;
  componentReservationMap: Map<string, { fgCode: string; fgDescription: string; reservedQty: number }[]>;
}): ExplodedBOMComponentSummary {
  const {
    bom,
    plan,
    selectedWeek,
    monthWeeks,
    totalWeekGrossTarget,
    perWeekGrossTargets,
    stockList,
    openingStockDate,
    vendorBuyers,
    vendorDeliverySchedules,
    componentUsageMap,
    componentReservationMap
  } = params;

  const stockSnapshot = getEffectiveStockSnapshot(
    bom.componentCode,
    stockList,
    selectedWeek,
    openingStockDate
  );

  const snapshotPhysicalStock = stockSnapshot.totalPhysicalStock;
  const safetyStock = stockSnapshot.safetyStock;
  const effectiveStockDate = stockSnapshot.effectiveDate;
  const stockItem = stockSnapshot.primaryItem;
  const unrestrictedStock = stockSnapshot.unrestrictedStock;
  const inQualityInsp = stockSnapshot.inQualityInsp;

  const sharedInFGs = componentUsageMap.get(bom.componentCode) || [];
  const isCommonPart = sharedInFGs.length > 1;

  const allReservations = componentReservationMap.get(bom.componentCode) || [];
  const otherReservations = allReservations.filter((r) => r.fgCode !== plan.fgCode);
  const stockReservedByOtherFGs = otherReservations.reduce((sum, r) => sum + r.reservedQty, 0);

  const totalReservedStockAcrossAll = allReservations.reduce((sum, r) => sum + r.reservedQty, 0);
  const reservedByFGs = allReservations.map((r) => ({
    fgCode: r.fgCode,
    fgDescription: r.fgDescription,
    reservedQty: r.reservedQty,
    isThisFG: r.fgCode === plan.fgCode
  }));

  const vb = vendorBuyers.find(
    (v) =>
      (v.suppliedComponents && v.suppliedComponents.includes(bom.componentCode)) ||
      (v as any).componentCode === bom.componentCode
  );
  const vendorCode = vb ? vb.vendorCode : 'V-AUTO';
  const vendorName = vb ? vb.vendorName : 'Primary Supplier';
  const buyerName = vb ? vb.buyerName : 'Assigned Category Buyer';
  const leadTimeDays = vb ? vb.leadTimeDays : 7;

  const initialWeekDetails: ExplodedBOMWeekDetail[] = monthWeeks.map((w) => {
    const wFgGross = perWeekGrossTargets[w.id] ?? (plan.weeklyBreakdown[w.id] || 0);
    return {
      weekId: w.id,
      weekNo: w.weekNo,
      weekLabel: w.weekLabel,
      startDate: w.startDate,
      endDate: w.endDate,
      daysCount: w.daysCount,
      workingDays: w.workingDays,
      fgGrossTarget: wFgGross,
      isPrior: w.weekNo < selectedWeek.weekNo,
      isCurrent: w.weekNo === selectedWeek.weekNo,
      isFuture: w.weekNo > selectedWeek.weekNo,
      grossRequired: Math.round(wFgGross * bom.qty),
      scheduledInward: 0,
      projectedClosing: 0,
      deficit: 0,
      status: 'ADEQUATE',
      currentStock: snapshotPhysicalStock,
      safetyStock
    };
  });

  const tempCompForSim: ExplodedBOMComponentSummary = {
    id: `exp-${bom.id}`,
    componentCode: bom.componentCode,
    componentDescription: bom.componentDescription,
    category: bom.category,
    uom: bom.uom,
    bomQty: bom.qty,
    currentStock: Math.max(0, snapshotPhysicalStock - stockReservedByOtherFGs),
    safetyStock,
    isCommonPart,
    sharedInFGsCount: sharedInFGs.length,
    sharedInFGs,
    totalPhysicalStock: snapshotPhysicalStock,
    reservedStock: totalReservedStockAcrossAll,
    reservedByFGs,
    unreservedAvailableStock: Math.max(0, snapshotPhysicalStock - stockReservedByOtherFGs),
    totalRequiredForWeekWithBacklog: Math.round(totalWeekGrossTarget * bom.qty),
    stockDeficit: 0,
    isCriticalShortage: false,
    stockCoverageFgUnits: 0,
    vendorCode,
    vendorName,
    buyerName,
    leadTimeDays,
    deliverySchedules: [],
    totalScheduledInward: 0,
    projectedStockWithDeliveries: 0,
    projectedDeficitWithDeliveries: 0,
    projectedCoverageFgUnits: 0,
    scheduleHealth: 'ADEQUATE',
    productionImpactSummary: '',
    weekDetails: initialWeekDetails,
    hasNextWeekRisk: false,
    hasForwardRisk: false,
    unrestrictedStock,
    inQualityInsp,
    stockDate: effectiveStockDate,
    uploadDate: stockItem?.uploadDate || effectiveStockDate
  };

  const weekDetails: ExplodedBOMWeekDetail[] = monthWeeks.map((w) => {
    const isPrior = w.weekNo < selectedWeek.weekNo;
    const isCurrent = w.weekNo === selectedWeek.weekNo;
    const isFuture = w.weekNo > selectedWeek.weekNo;

    const wFgGross = isCurrent
      ? totalWeekGrossTarget
      : (perWeekGrossTargets[w.id] ?? (plan.weeklyBreakdown[w.id] || 0));
    const grossReq = Math.round(wFgGross * bom.qty);

    const weekDeliveries = vendorDeliverySchedules.filter((s) => {
      const matchesComp = s.componentCode === bom.componentCode && s.deliveryStatus !== 'CANCELLED';
      const matchesWeek =
        s.weekId === w.id ||
        (w.startDate &&
          w.endDate &&
          s.expectedDeliveryDate >= w.startDate &&
          s.expectedDeliveryDate <= w.endDate);
      return matchesComp && matchesWeek;
    });

    const scheduledInward = weekDeliveries.reduce((sum, s) => sum + s.promisedQty, 0);

    const wSim = simulateBOMComponentDailyTimeline(
      tempCompForSim,
      plan.fgCode,
      plan.fgDescription,
      wFgGross,
      w,
      vendorDeliverySchedules,
      {
        effectiveStockDate,
        stockList,
        monthWeeks,
        weekGrossTargets: perWeekGrossTargets
      }
    );

    const activeDays = wSim.days.filter((d) => !d.isFrozen);
    const weekOpeningStock =
      activeDays.length > 0 ? activeDays[0].openingStock : (wSim.days[0]?.openingStock ?? 0);
    const weekClosingStock =
      activeDays.length > 0
        ? activeDays[activeDays.length - 1].endingStock
        : (wSim.days[wSim.days.length - 1]?.endingStock ?? 0);

    const deficit = weekClosingStock < 0 ? weekClosingStock : 0;

    let status: 'ADEQUATE' | 'INADEQUATE' | 'CRITICAL_NO_DELIVERY' | 'EXCESS' = 'ADEQUATE';
    if (deficit < 0) {
      status = scheduledInward === 0 ? 'CRITICAL_NO_DELIVERY' : 'INADEQUATE';
    } else {
      status = scheduledInward > 0 ? 'EXCESS' : 'ADEQUATE';
    }

    return {
      weekId: w.id,
      weekNo: w.weekNo,
      weekLabel: w.weekLabel,
      startDate: w.startDate,
      endDate: w.endDate,
      daysCount: w.daysCount,
      workingDays: w.workingDays,
      fgGrossTarget: wFgGross,
      isPrior,
      isCurrent,
      isFuture,
      grossRequired: grossReq,
      scheduledInward,
      projectedClosing: weekClosingStock,
      deficit,
      status,
      currentStock: weekOpeningStock,
      safetyStock
    };
  });

  const currentWeekDetail = weekDetails.find((wd) => wd.weekId === selectedWeek.id);
  const totalPhysicalStock =
    currentWeekDetail !== undefined ? currentWeekDetail.currentStock : snapshotPhysicalStock;

  const unreservedAvailableStock = totalPhysicalStock - stockReservedByOtherFGs;
  const currentStock = unreservedAvailableStock;

  const totalRequiredForWeekWithBacklog = Math.round(totalWeekGrossTarget * bom.qty);
  const stockDeficit = currentStock - totalRequiredForWeekWithBacklog;
  const isCriticalShortage = stockDeficit < 0;

  const stockCoverageFgUnits =
    bom.qty > 0 ? Math.max(0, Math.floor(currentStock / bom.qty)) : totalWeekGrossTarget;

  const deliverySchedules = vendorDeliverySchedules.filter((s) => {
    const matchesComp = s.componentCode === bom.componentCode;
    const matchesWeek =
      s.weekId === selectedWeek.id ||
      (selectedWeek.startDate &&
        selectedWeek.endDate &&
        s.expectedDeliveryDate >= selectedWeek.startDate &&
        s.expectedDeliveryDate <= selectedWeek.endDate);
    return matchesComp && matchesWeek;
  });

  const totalScheduledInward = deliverySchedules.reduce((sum, s) => sum + s.promisedQty, 0);
  const projectedStockWithDeliveries = currentStock + totalScheduledInward;
  const projectedDeficitWithDeliveries =
    projectedStockWithDeliveries - totalRequiredForWeekWithBacklog;
  const projectedCoverageFgUnits =
    bom.qty > 0 ? Math.max(0, Math.floor(projectedStockWithDeliveries / bom.qty)) : totalWeekGrossTarget;

  let scheduleHealth: 'ADEQUATE' | 'INADEQUATE' | 'CRITICAL_NO_DELIVERY' | 'EXCESS' = 'ADEQUATE';
  let productionImpactSummary = '';

  if (!isCriticalShortage) {
    scheduleHealth = totalScheduledInward > 0 ? 'EXCESS' : 'ADEQUATE';
    productionImpactSummary = `Stock (${currentStock.toLocaleString()} ${bom.uom}) is sufficient for Week ${selectedWeek.weekNo} target (${totalWeekGrossTarget.toLocaleString()} FGs). No risk.`;
  } else if (totalScheduledInward === 0) {
    scheduleHealth = 'CRITICAL_NO_DELIVERY';
    productionImpactSummary = `CRITICAL NO PO / DELIVERY: Stock covers ${stockCoverageFgUnits.toLocaleString()} FGs. Line will starve after ${stockCoverageFgUnits.toLocaleString()} units with NO vendor inward!`;
  } else if (projectedDeficitWithDeliveries < 0) {
    scheduleHealth = 'INADEQUATE';
    const shortageGap = totalWeekGrossTarget - projectedCoverageFgUnits;
    productionImpactSummary = `INADEQUATE PROMISE: Vendor promised ${totalScheduledInward.toLocaleString()} ${bom.uom} vs deficit ${Math.abs(stockDeficit).toLocaleString()} needed. Assembly capped at ${projectedCoverageFgUnits.toLocaleString()} FGs (loss of ${shortageGap.toLocaleString()} FGs).`;
  } else {
    scheduleHealth = 'ADEQUATE';
    const dates = deliverySchedules.map((s) => s.expectedDeliveryDate.slice(5)).join(', ');
    productionImpactSummary = `RECOVERABLE: Initial stock covers ${stockCoverageFgUnits.toLocaleString()} units. Vendor delivery of ${totalScheduledInward.toLocaleString()} ${bom.uom} [${dates}] fulfills 100% of plan.`;
  }

  const nextWeekObj = monthWeeks.find((w) => w.weekNo === selectedWeek.weekNo + 1);
  const nextWeekDetail = nextWeekObj
    ? weekDetails.find((wd) => wd.weekNo === nextWeekObj.weekNo)
    : undefined;
  const hasNextWeekRisk = nextWeekDetail
    ? nextWeekDetail.deficit < 0 ||
      nextWeekDetail.status === 'INADEQUATE' ||
      nextWeekDetail.status === 'CRITICAL_NO_DELIVERY'
    : false;
  const hasForwardRisk = weekDetails.some(
    (wd) =>
      wd.isFuture &&
      (wd.deficit < 0 || wd.status === 'INADEQUATE' || wd.status === 'CRITICAL_NO_DELIVERY')
  );

  return {
    id: `exp-${bom.id}`,
    componentCode: bom.componentCode,
    componentDescription: bom.componentDescription,
    category: bom.category,
    uom: bom.uom,
    bomQty: bom.qty,
    currentStock,
    safetyStock,
    isCommonPart,
    sharedInFGsCount: sharedInFGs.length,
    sharedInFGs,
    totalPhysicalStock,
    reservedStock: totalReservedStockAcrossAll,
    reservedByFGs,
    unreservedAvailableStock,
    totalRequiredForWeekWithBacklog,
    stockDeficit,
    isCriticalShortage,
    stockCoverageFgUnits,
    vendorCode,
    vendorName,
    buyerName,
    leadTimeDays,
    deliverySchedules,
    totalScheduledInward,
    projectedStockWithDeliveries,
    projectedDeficitWithDeliveries,
    projectedCoverageFgUnits,
    scheduleHealth,
    productionImpactSummary,
    weekDetails,
    nextWeekNo: nextWeekObj ? nextWeekObj.weekNo : undefined,
    nextWeekGrossReq: nextWeekDetail ? nextWeekDetail.grossRequired : 0,
    nextWeekInward: nextWeekDetail ? nextWeekDetail.scheduledInward : 0,
    nextWeekClosingStock: nextWeekDetail ? nextWeekDetail.projectedClosing : 0,
    nextWeekDeficit: nextWeekDetail ? nextWeekDetail.deficit : 0,
    hasNextWeekRisk,
    hasForwardRisk,
    unrestrictedStock,
    inQualityInsp,
    stockDate: effectiveStockDate,
    uploadDate: stockItem?.uploadDate || effectiveStockDate
  };
}
