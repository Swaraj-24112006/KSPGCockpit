import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  MonthlyPlanItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  MondayReviewActionItem,
  FGPlanFreezeItem,
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  FGWeekDetailSummary,
  PreviousMonthPerformance
} from '../types';
import { isDateInWeek } from './weeklyMrpEngine';
import { pickDefaultWeek, buildStandardMonthWeeks } from './dateContext';
import {
  getPreviousMonthString,
  precomputeCockpitMaps,
  computeExplodedBomComponentSummary
} from './mondayReviewHelpers';

export function computeMondayReviewCockpit(
  selectedMonth: string,
  selectedWeekId: string | undefined,
  monthlyPlans: MonthlyPlanItem[],
  weeks: WeekDefinition[],
  boms: BOMItem[],
  vendorBuyers: VendorBuyerItem[],
  mb51List: MB51TransactionItem[],
  stockList: StockReportItem[],
  vendorDeliverySchedules: VendorDeliverySchedule[],
  mondayReviewActions: MondayReviewActionItem[],
  planFreezeList: FGPlanFreezeItem[] = [],
  openingStockDate?: string
): {
  cockpitItems: FGWeekProductionCockpitItem[];
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  overallBacklogUnits: number;
  totalWeekTargetUnits: number;
  criticalFGsCount: number;
  inadequateDeliveryCount: number;
  nextWeekCriticalFGsCount: number;
  activeEscalationsCount: number;
  frozenFGsCount: number;
} {
  const monthWeeks = weeks
    .filter((w) => w.month === selectedMonth)
    .sort((a, b) => a.weekNo - b.weekNo);

  let selectedWeek = monthWeeks.find((w) => w.id === selectedWeekId);
  if (!selectedWeek) {
    selectedWeek =
      pickDefaultWeek(monthWeeks, selectedMonth) ??
      buildStandardMonthWeeks(selectedMonth)[0];
  }

  const priorWeeks = monthWeeks.filter((w) => w.weekNo < selectedWeek.weekNo);
  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);

  const { fgAllWeeksGrossTargetsMap, componentReservationMap, componentUsageMap } =
    precomputeCockpitMaps({
      selectedMonth,
      selectedWeek,
      monthWeeks,
      priorWeeks,
      monthPlans,
      boms,
      mb51List,
      planFreezeList
    });

  let overallBacklogUnits = 0;
  let totalWeekTargetUnits = 0;
  let criticalFGsCount = 0;
  let inadequateDeliveryCount = 0;
  let activeEscalationsCount = 0;
  let frozenFGsCount = 0;

  const cockpitItems: FGWeekProductionCockpitItem[] = monthPlans.map((plan) => {
    const freezeRec = planFreezeList.find(
      (f) => f.fgCode === plan.fgCode && (f.weekId ? f.weekId === selectedWeek.id : f.month === selectedMonth)
    );
    const freezeStatus = freezeRec ? freezeRec.status : 'DRAFT';
    if (freezeStatus === 'FROZEN') {
      frozenFGsCount++;
    }

    const prevMonthStr = getPreviousMonthString(selectedMonth);
    const prevMonthTarget = Math.round(plan.monthlyTarget * 0.95);
    const prevMonthActual = Math.round(prevMonthTarget * 0.94);
    const prevMonthBacklog = Math.max(0, prevMonthTarget - prevMonthActual);
    const prevMonthAchieveRate = Math.round((prevMonthActual / (prevMonthTarget || 1)) * 100);

    const previousMonthPerf: PreviousMonthPerformance = {
      month: prevMonthStr,
      target: prevMonthTarget,
      actual: prevMonthActual,
      achievementRate: prevMonthAchieveRate,
      backlogCarriedOver: prevMonthBacklog
    };

    const priorWeeksBreakdown = priorWeeks.map((pw) => {
      const planTarget = plan.weeklyBreakdown[pw.id] || 0;
      const actualProd = mb51List
        .filter((tx) => {
          const isMvt101 = tx.movementType === '101';
          const isThisFG = tx.partNumber === plan.fgCode;
          const matchesWeek = tx.weekId === pw.id || isDateInWeek(tx.postingDate, pw);
          return isMvt101 && isThisFG && matchesWeek;
        })
        .reduce((sum, tx) => sum + tx.quantity, 0);

      return {
        weekNo: pw.weekNo,
        weekLabel: pw.weekLabel,
        planTarget,
        actualProd,
        backlog: Math.max(0, planTarget - actualProd)
      };
    });

    const priorBacklog = priorWeeksBreakdown.reduce((sum, item) => sum + item.backlog, 0);
    overallBacklogUnits += priorBacklog;

    const currentWeekPlanTarget = plan.weeklyBreakdown[selectedWeek.id] || 0;
    const totalWeekGrossTarget = currentWeekPlanTarget + priorBacklog;
    totalWeekTargetUnits += totalWeekGrossTarget;

    const currentWeekActualProd = mb51List
      .filter((tx) => {
        const isMvt101 = tx.movementType === '101';
        const isThisFG = tx.partNumber === plan.fgCode;
        const matchesWeek = tx.weekId === selectedWeek.id || isDateInWeek(tx.postingDate, selectedWeek);
        return isMvt101 && isThisFG && matchesWeek;
      })
      .reduce((sum, tx) => sum + tx.quantity, 0);

    const currentWeekRemainingToBuild = Math.max(0, totalWeekGrossTarget - currentWeekActualProd);

    const priorElapsedWorkingDays = priorWeeks.reduce(
      (sum, pw) => sum + (pw.workingDays || pw.daysCount || 6),
      0
    );
    const priorActualSum = priorWeeksBreakdown.reduce((sum, item) => sum + item.actualProd, 0);
    const totalMonthWorkingDays = monthWeeks.reduce(
      (sum, w) => sum + (w.workingDays || w.daysCount || 6),
      0
    );
    const currentWeekWorkingDays = selectedWeek.workingDays || selectedWeek.daysCount || 6;
    const remainingMonthWorkingDays = Math.max(1, totalMonthWorkingDays - priorElapsedWorkingDays);
    const totalCompletedActual = priorActualSum + currentWeekActualProd;
    const remainingMonthlyTarget = Math.max(0, plan.monthlyTarget - totalCompletedActual);

    const currentDailyRate =
      priorElapsedWorkingDays > 0
        ? Math.round(priorActualSum / priorElapsedWorkingDays)
        : currentWeekActualProd > 0
        ? Math.round(currentWeekActualProd)
        : 0;

    const askingDailyRate =
      currentWeekWorkingDays > 0
        ? Math.round(totalWeekGrossTarget / currentWeekWorkingDays)
        : totalWeekGrossTarget;

    const monthlyAskingDailyRate = Math.round(remainingMonthlyTarget / remainingMonthWorkingDays);
    const ratePaceGap = askingDailyRate - currentDailyRate;

    const fgBOMItems = boms.filter((b) => b.fgCode === plan.fgCode);
    const miniFactory = (fgBOMItems.find((b) => b.miniFactory)?.miniFactory || '').trim() || 'Unassigned';
    const line = fgBOMItems.find((b) => b.line)?.line || 'Line-1';

    let fgCriticalShortages = 0;
    let fgInadequateSchedules = 0;
    let minStockBuildable = totalWeekGrossTarget > 0 ? 999999 : 0;
    let minProjectedBuildable = totalWeekGrossTarget > 0 ? 999999 : 0;
    let bottleneckCode = '';
    let bottleneckDesc = '';

    const perWeekGrossTargets = fgAllWeeksGrossTargetsMap.get(plan.fgCode) || {};

    const explodedBOM: ExplodedBOMComponentSummary[] = fgBOMItems.map((bom) => {
      const compSummary = computeExplodedBomComponentSummary({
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
      });

      if (compSummary.stockCoverageFgUnits < minStockBuildable) {
        minStockBuildable = compSummary.stockCoverageFgUnits;
        bottleneckCode = bom.componentCode;
        bottleneckDesc = bom.componentDescription;
      }

      if (compSummary.projectedCoverageFgUnits < minProjectedBuildable) {
        minProjectedBuildable = compSummary.projectedCoverageFgUnits;
      }

      if (compSummary.isCriticalShortage) {
        fgCriticalShortages++;
        if (
          compSummary.scheduleHealth === 'CRITICAL_NO_DELIVERY' ||
          compSummary.scheduleHealth === 'INADEQUATE'
        ) {
          fgInadequateSchedules++;
        }
      }

      return compSummary;
    });

    const nextWeekObj = monthWeeks.find((w) => w.weekNo === selectedWeek.weekNo + 1);
    const nextWeekCriticalCount = explodedBOM.filter((b) => b.hasNextWeekRisk).length;
    const hasNextWeekRisk = nextWeekCriticalCount > 0;
    const nextWeekBottleneck = explodedBOM.find((b) => b.hasNextWeekRisk);
    const nextWeekBottleneckDesc = nextWeekBottleneck
      ? `${nextWeekBottleneck.componentCode} (${nextWeekBottleneck.componentDescription})`
      : undefined;

    const allWeeksDetail: FGWeekDetailSummary[] = monthWeeks.map((w) => {
      const isPrior = w.weekNo < selectedWeek.weekNo;
      const isCurrent = w.weekNo === selectedWeek.weekNo;
      const isFuture = w.weekNo > selectedWeek.weekNo;
      const planTarget = plan.weeklyBreakdown[w.id] || 0;

      const actualProd = mb51List
        .filter((tx) => {
          const isMvt101 = tx.movementType === '101';
          const isThisFG = tx.partNumber === plan.fgCode;
          const matchesWeek = tx.weekId === w.id || isDateInWeek(tx.postingDate, w);
          return isMvt101 && isThisFG && matchesWeek;
        })
        .reduce((sum, tx) => sum + tx.quantity, 0);

      const backlog = isPrior ? Math.max(0, planTarget - actualProd) : 0;
      const grossTarget = isCurrent ? totalWeekGrossTarget : planTarget;
      const stockBuildable = isCurrent
        ? minStockBuildable === 999999
          ? grossTarget
          : minStockBuildable
        : planTarget;
      const deliveriesBuildable = isCurrent
        ? minProjectedBuildable === 999999
          ? grossTarget
          : minProjectedBuildable
        : planTarget;
      const gap = Math.max(0, grossTarget - deliveriesBuildable);

      let rmStatus: 'CLEAR' | 'CRITICAL' | 'INADEQUATE' = 'CLEAR';
      if (gap > 0) {
        rmStatus = 'INADEQUATE';
      } else if (stockBuildable < grossTarget) {
        rmStatus = 'CRITICAL';
      }

      return {
        weekId: w.id,
        weekNo: w.weekNo,
        weekLabel: w.weekLabel,
        isPrior,
        isCurrent,
        isFuture,
        planTarget,
        actualProd,
        backlog,
        grossTarget,
        stockBuildable,
        deliveriesBuildable,
        gap,
        rmStatus
      };
    });

    let fgHealthStatus:
      | 'CRITICAL_SHORTAGE'
      | 'INADEQUATE_SCHEDULE'
      | 'SCHEDULE_ON_TRACK'
      | 'CLEAR_SEAMLESS' = 'CLEAR_SEAMLESS';

    if (fgInadequateSchedules > 0) {
      fgHealthStatus = 'INADEQUATE_SCHEDULE';
      inadequateDeliveryCount++;
      criticalFGsCount++;
    } else if (fgCriticalShortages > 0) {
      fgHealthStatus = 'SCHEDULE_ON_TRACK';
      criticalFGsCount++;
    } else {
      fgHealthStatus = 'CLEAR_SEAMLESS';
    }

    const matchingActions = mondayReviewActions.filter(
      (a) => a.fgCode === plan.fgCode && (a.weekId === selectedWeek.id || a.month === selectedMonth)
    );
    const hasActiveEscalations = matchingActions.some(
      (a) =>
        a.status === 'ESCALATED_LEVEL_1' ||
        a.status === 'ESCALATED_LEVEL_2' ||
        a.status === 'ESCALATED_LEVEL_3'
    );
    if (hasActiveEscalations) {
      activeEscalationsCount++;
    }

    return {
      fgCode: plan.fgCode,
      fgDescription: plan.fgDescription,
      customerName: plan.customerName,
      miniFactory,
      line,
      monthlyTarget: plan.monthlyTarget,
      selectedWeek,
      freezeStatus,
      frozenAt: freezeRec?.frozenAt,
      frozenBy: freezeRec?.frozenBy,
      freezeNotes: freezeRec?.freezeNotes,
      previousMonthPerf,
      priorBacklog,
      priorWeeksBreakdown,
      currentWeekPlanTarget,
      totalWeekGrossTarget,
      currentWeekActualProd,
      currentWeekRemainingToBuild,
      allWeeksDetail,
      explodedBOM,
      criticalComponentsCount: fgCriticalShortages,
      inadequateScheduleCount: fgInadequateSchedules,
      nextWeekCriticalCount,
      hasNextWeekRisk,
      nextWeekBottleneckDesc,
      nextWeekNo: nextWeekObj ? nextWeekObj.weekNo : undefined,
      maxBuildableFGWithStock: minStockBuildable === 999999 ? totalWeekGrossTarget : minStockBuildable,
      maxBuildableFGWithDeliveries:
        minProjectedBuildable === 999999 ? totalWeekGrossTarget : minProjectedBuildable,
      bottleneckComponentCode: bottleneckCode,
      bottleneckComponentDesc: bottleneckDesc,
      fgHealthStatus,
      hasActiveEscalations,
      mondayReviewActions: matchingActions,
      currentDailyRate,
      askingDailyRate,
      monthlyAskingDailyRate,
      ratePaceGap
    };
  });

  const nextWeekCriticalFGsCount = cockpitItems.filter((i) => i.hasNextWeekRisk).length;

  return {
    cockpitItems,
    selectedWeek,
    monthWeeks,
    overallBacklogUnits,
    totalWeekTargetUnits,
    criticalFGsCount,
    inadequateDeliveryCount,
    nextWeekCriticalFGsCount,
    activeEscalationsCount,
    frozenFGsCount
  };
}
