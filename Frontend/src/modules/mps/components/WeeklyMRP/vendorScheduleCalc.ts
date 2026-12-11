import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  MonthlyPlanItem,
  StockReportItem,
  VendorDeliverySchedule,
  FGPlanFreezeItem
} from '../../types';
import { isDateInWeek } from '../../utils/weeklyMrpEngine';
import { getEffectiveStockSnapshot } from '../../utils/mb52LockEngine';
import { ConsolidatedComponentRow } from './vendorScheduleModels';

export function computeConsolidatedVendorRows(params: {
  monthlyPlans: MonthlyPlanItem[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  selectedMonth: string;
  monthWeeks: WeekDefinition[];
  scopeMode: 'WEEK' | 'MONTH';
  activeWeek?: WeekDefinition;
  openingStockDate?: string;
  planFreezeList?: FGPlanFreezeItem[];
}): ConsolidatedComponentRow[] {
  const {
    monthlyPlans,
    boms,
    vendorBuyers,
    stockList,
    vendorDeliverySchedules,
    selectedMonth,
    monthWeeks,
    scopeMode,
    activeWeek,
    openingStockDate,
    planFreezeList
  } = params;

  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);

  const compMap = new Map<
    string,
    {
      componentCode: string;
      componentDescription: string;
      category: 'RM' | 'PM';
      uom: string;
      usedInFGs: { fgCode: string; fgDescription: string; usagePerFG: number }[];
    }
  >();

  boms.forEach((bom) => {
    const existing = compMap.get(bom.componentCode);
    if (existing) {
      if (!existing.usedInFGs.some((f) => f.fgCode === bom.fgCode)) {
        existing.usedInFGs.push({
          fgCode: bom.fgCode,
          fgDescription: bom.fgDescription,
          usagePerFG: bom.qty
        });
      }
    } else {
      compMap.set(bom.componentCode, {
        componentCode: bom.componentCode,
        componentDescription: bom.componentDescription,
        category: bom.category || (bom.componentCode.startsWith('8') ? 'PM' : 'RM'),
        uom: bom.uom,
        usedInFGs: [
          {
            fgCode: bom.fgCode,
            fgDescription: bom.fgDescription,
            usagePerFG: bom.qty
          }
        ]
      });
    }
  });

  const rows: ConsolidatedComponentRow[] = [];

  compMap.forEach((comp) => {
    const vbMapping = vendorBuyers.find((vb) => vb.suppliedComponents.includes(comp.componentCode));
    const buyerName = vbMapping ? vbMapping.buyerName : 'Unassigned Buyer';
    const vendorName = vbMapping ? vbMapping.vendorName : 'Direct Vendor';
    const vendorCode = vbMapping ? vbMapping.vendorCode : 'V-NONE';
    const leadTimeDays = vbMapping ? vbMapping.leadTimeDays : 7;

    const weeklyGrossReq: Record<string, number> = {};
    const weeklyInwardDeliveries: Record<string, number> = {};
    const weeklySchedules: Record<string, VendorDeliverySchedule[]> = {};
    const weeklyOpeningStock: Record<string, number> = {};
    const weeklyClosingStock: Record<string, number> = {};

    let monthTotalGrossReq = 0;
    let monthTotalInward = 0;
    let rollingPhysical = 0;
    let hasRollingBaseline = false;
    let lastSnapshotDate = '';

    monthWeeks.forEach((week) => {
      const snap = getEffectiveStockSnapshot(comp.componentCode, stockList, week, openingStockDate);
      const snapDate = snap.effectiveDate;
      const isNewUploadInWeek =
        snapDate &&
        snapDate !== lastSnapshotDate &&
        week.startDate &&
        week.endDate &&
        snapDate >= week.startDate &&
        snapDate <= week.endDate;

      if (!hasRollingBaseline || isNewUploadInWeek) {
        rollingPhysical = snap.totalPhysicalStock;
        hasRollingBaseline = true;
        lastSnapshotDate = snapDate || '';
      }

      weeklyOpeningStock[week.id] = Math.round(rollingPhysical);

      let grossReq = 0;
      comp.usedInFGs.forEach((fgUsage) => {
        const fgPlan = monthPlans.find((p) => p.fgCode === fgUsage.fgCode);
        if (fgPlan) {
          const fgWeekQty = fgPlan.weeklyBreakdown[week.id] || 0;
          grossReq += fgWeekQty * fgUsage.usagePerFG;
        }
      });
      grossReq = Math.round(grossReq);
      weeklyGrossReq[week.id] = grossReq;
      monthTotalGrossReq += grossReq;

      const schedulesForWeek = vendorDeliverySchedules.filter((s) => {
        if (s.componentCode !== comp.componentCode) return false;
        if (s.deliveryStatus === 'CANCELLED') return false;
        if (s.weekId === week.id) return true;
        return isDateInWeek(s.expectedDeliveryDate, week);
      });

      weeklySchedules[week.id] = schedulesForWeek;
      const totalInwardForWeek = schedulesForWeek.reduce((sum, s) => sum + (s.promisedQty || 0), 0);
      weeklyInwardDeliveries[week.id] = totalInwardForWeek;
      monthTotalInward += totalInwardForWeek;

      rollingPhysical = rollingPhysical + totalInwardForWeek - grossReq;
      weeklyClosingStock[week.id] = Math.round(rollingPhysical);
    });

    const isCommon = comp.usedInFGs.length > 1;
    const baseStockForScope =
      scopeMode === 'WEEK' && activeWeek && weeklyOpeningStock[activeWeek.id] !== undefined
        ? weeklyOpeningStock[activeWeek.id]
        : (monthWeeks[0] ? (weeklyOpeningStock[monthWeeks[0].id] ?? 0) : 0);
    const totalPhysicalStock = baseStockForScope;
    let reservedStock = 0;
    if (planFreezeList && planFreezeList.length > 0) {
      comp.usedInFGs.forEach((fgUsage) => {
        const freeze = planFreezeList.find(
          (f) =>
            f.fgCode === fgUsage.fgCode &&
            (f.weekId ? f.weekId === (activeWeek?.id || '') : f.month === selectedMonth)
        );
        if (freeze && freeze.status === 'FROZEN') {
          const fgPlan = monthPlans.find((p) => p.fgCode === fgUsage.fgCode);
          const target =
            scopeMode === 'WEEK' && activeWeek
              ? (fgPlan?.weeklyBreakdown[activeWeek.id] || 0)
              : (fgPlan?.monthlyTarget || 0);
          reservedStock += Math.round(target * fgUsage.usagePerFG);
        }
      });
    }
    const availableStock = totalPhysicalStock - reservedStock;

    let selectedScopeGrossReq = 0;
    let selectedScopeInward = 0;
    let activeSchedulesForScope: VendorDeliverySchedule[] = [];

    if (scopeMode === 'WEEK' && activeWeek) {
      selectedScopeGrossReq = weeklyGrossReq[activeWeek.id] || 0;
      selectedScopeInward = weeklyInwardDeliveries[activeWeek.id] || 0;
      activeSchedulesForScope = weeklySchedules[activeWeek.id] || [];
    } else {
      selectedScopeGrossReq = monthTotalGrossReq;
      selectedScopeInward = monthTotalInward;
      activeSchedulesForScope = vendorDeliverySchedules.filter(
        (s) => s.componentCode === comp.componentCode && s.deliveryStatus !== 'CANCELLED'
      );
    }

    const selectedScopeBalance = availableStock + selectedScopeInward - selectedScopeGrossReq;
    const selectedScopeDeficit = selectedScopeBalance < 0 ? Math.abs(selectedScopeBalance) : 0;
    const hasShortage = selectedScopeBalance < 0;

    const lastWeekId = monthWeeks[monthWeeks.length - 1]?.id;
    const monthEndingBalance =
      lastWeekId && weeklyClosingStock[lastWeekId] !== undefined
        ? weeklyClosingStock[lastWeekId]
        : availableStock + monthTotalInward - monthTotalGrossReq;

    rows.push({
      componentCode: comp.componentCode,
      componentDescription: comp.componentDescription,
      category: comp.category,
      uom: comp.uom,
      isCommonPart: isCommon,
      usedInFGs: comp.usedInFGs,
      sharedInFGsCount: comp.usedInFGs.length,
      buyerName,
      vendorName,
      vendorCode,
      leadTimeDays,
      totalPhysicalStock,
      reservedStock,
      availableStock,
      weeklyGrossReq,
      weeklyInwardDeliveries,
      weeklySchedules,
      selectedScopeGrossReq,
      selectedScopeInward,
      selectedScopeBalance,
      selectedScopeDeficit,
      hasShortage,
      activeSchedulesForScope,
      monthTotalGrossReq,
      monthTotalInward,
      monthEndingBalance
    });
  });

  return rows.sort((a, b) => {
    if (a.hasShortage && !b.hasShortage) return -1;
    if (!a.hasShortage && b.hasShortage) return 1;
    if (a.isCommonPart && !b.isCommonPart) return -1;
    if (!a.isCommonPart && b.isCommonPart) return 1;
    return a.componentCode.localeCompare(b.componentCode);
  });
}
