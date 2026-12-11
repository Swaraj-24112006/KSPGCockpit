import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule
} from '../../types';
import { isDateInWeek } from '../../utils/weeklyMrpEngine';
import { getEffectiveStockSnapshot } from '../../utils/mb52LockEngine';

export interface ShortageTableRow {
  componentCode: string;
  componentDescription: string;
  category: string;
  uom: string;
  storageLocation: string;
  availableFreeStock: number;
  requirementQty: number;
  scheduledDeliveriesQty: number;
  shortageQty: number;
  stoppageDay: string;
  stockoutWeekLabel?: string;
  impactedFGs: {
    fgCode: string;
    fgDescription: string;
    customerName: string;
    line: string;
  }[];
  vendorName: string;
  vendorCode: string;
  vendorCity: string;
  buyerName: string;
  buyerEmail: string;
}

export interface FgGrossTargetInfo {
  plan: MonthlyPlanItem;
  priorBacklog: number;
  currentWeekGrossTarget: number;
  perWeekGrossTarget: Record<string, number>;
  remainingMonthGrossTarget: number;
}

export function buildFgGrossTargets(
  monthlyPlans: MonthlyPlanItem[],
  selectedMonth: string,
  priorWeeks: WeekDefinition[],
  remainingWeeks: WeekDefinition[],
  currentWeek: WeekDefinition,
  mb51List: MB51TransactionItem[]
): Map<string, FgGrossTargetInfo> {
  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);
  const map = new Map<string, FgGrossTargetInfo>();

  monthPlans.forEach((plan) => {
    const priorBacklog = priorWeeks.reduce((sum, pw) => {
      const pTarget = plan.weeklyBreakdown[pw.id] || 0;
      const actual101 = mb51List
        .filter((tx) => {
          const isMvt101 = tx.movementType === '101';
          const isThisFG = tx.partNumber === plan.fgCode;
          const matchesWeek = tx.weekId === pw.id || isDateInWeek(tx.postingDate, pw);
          return isMvt101 && isThisFG && matchesWeek;
        })
        .reduce((s, tx) => s + tx.quantity, 0);
      return sum + Math.max(0, pTarget - actual101);
    }, 0);

    const perWeekGrossTarget: Record<string, number> = {};
    let remainingMonthGrossTarget = 0;

    remainingWeeks.forEach((w) => {
      const wPlan = plan.weeklyBreakdown[w.id] || 0;
      const wGross = w.id === currentWeek.id ? wPlan + priorBacklog : wPlan;
      perWeekGrossTarget[w.id] = wGross;
      remainingMonthGrossTarget += wGross;
    });

    map.set(plan.fgCode, {
      plan,
      priorBacklog,
      currentWeekGrossTarget: perWeekGrossTarget[currentWeek.id] || 0,
      perWeekGrossTarget,
      remainingMonthGrossTarget
    });
  });

  return map;
}

export function computeOnePagerShortages(params: {
  boms: BOMItem[];
  stockList: StockReportItem[];
  vendorBuyers: VendorBuyerItem[];
  fgGrossTargets: Map<string, FgGrossTargetInfo>;
  horizon: 'CURRENT_WEEK' | 'EXTEND_MONTH_END';
  currentWeek: WeekDefinition;
  remainingWeeks: WeekDefinition[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  lastWeekInMonth: WeekDefinition;
  openingStockDate?: string;
}): ShortageTableRow[] {
  const {
    boms,
    stockList,
    vendorBuyers,
    fgGrossTargets,
    horizon,
    currentWeek,
    remainingWeeks,
    vendorDeliverySchedules,
    lastWeekInMonth,
    openingStockDate
  } = params;

  const uniqueCompCodes: string[] = Array.from(new Set(boms.map((b) => b.componentCode)));
  const rows: ShortageTableRow[] = [];

  uniqueCompCodes.forEach((compCode) => {
    const relevantBoms = boms.filter((b) => b.componentCode === compCode);
    if (relevantBoms.length === 0) return;

    const firstBom = relevantBoms[0];
    const category = firstBom.category || 'RM';
    const uom = firstBom.uom || 'PC';

    const snap = getEffectiveStockSnapshot(compCode, stockList, currentWeek, openingStockDate);
    const availableFreeStock = snap.totalPhysicalStock;
    const storageLocation = snap.stockItem?.storageLocation || 'RM01 (Central Stores)';

    const vb = vendorBuyers.find((v) => v.suppliedComponents.includes(compCode));
    const vendorCode = vb?.vendorCode || 'V-1001';
    const vendorName = vb?.vendorName || 'Primary Supplier';
    const vendorCity = vb?.city || 'Pune';
    const buyerName = vb?.buyerName || 'Category Buyer';
    const buyerEmail = vb?.buyerEmail || 'buyer@autoparts.com';

    const impactedFGs: ShortageTableRow['impactedFGs'] = [];
    relevantBoms.forEach((bom) => {
      const fgInfo = fgGrossTargets.get(bom.fgCode);
      if (!fgInfo) return;
      impactedFGs.push({
        fgCode: fgInfo.plan.fgCode,
        fgDescription: fgInfo.plan.fgDescription,
        customerName: fgInfo.plan.customerName || 'OEM Client',
        line: bom.line || 'Line-1'
      });
    });

    if (horizon === 'CURRENT_WEEK') {
      let currentWeekGrossReq = 0;
      relevantBoms.forEach((bom) => {
        const fgInfo = fgGrossTargets.get(bom.fgCode);
        if (fgInfo) {
          currentWeekGrossReq += Math.round(fgInfo.currentWeekGrossTarget * bom.qty);
        }
      });

      if (currentWeekGrossReq === 0) return;

      const currentWeekSchedules = vendorDeliverySchedules.filter((s) => {
        const matchComp = s.componentCode === compCode;
        const matchWeek =
          s.weekId === currentWeek.id ||
          (s.expectedDeliveryDate >= currentWeek.startDate && s.expectedDeliveryDate <= currentWeek.endDate);
        return matchComp && matchWeek;
      });

      const scheduledInward = currentWeekSchedules.reduce((sum, s) => sum + s.promisedQty, 0);
      const totalSupply = availableFreeStock + scheduledInward;
      const deficitQty = Math.max(0, currentWeekGrossReq - totalSupply);

      const isShortage = deficitQty > 0 || (availableFreeStock < currentWeekGrossReq && scheduledInward === 0);
      if (!isShortage) return;

      const workingDays = currentWeek.workingDays || 6;
      const dailyBurn = workingDays > 0 ? currentWeekGrossReq / workingDays : 0;
      let stoppageDay = 'Stockout Day 1';

      if (currentWeek.startDate && currentWeek.endDate) {
        const startD = new Date(currentWeek.startDate + 'T00:00:00');
        const endD = new Date(currentWeek.endDate + 'T00:00:00');
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

        let curD = new Date(startD);
        let rollingStock = availableFreeStock;
        let stockoutFound = false;
        let workDayIdx = 0;

        while (curD <= endD) {
          const dayOfWeek = curD.getDay();
          const isWorking = dayOfWeek !== 0;
          const dateStr = `${curD.getFullYear()}-${String(curD.getMonth() + 1).padStart(2, '0')}-${String(curD.getDate()).padStart(2, '0')}`;

          if (isWorking) {
            workDayIdx++;
            const arrivalsToday = currentWeekSchedules
              .filter((s) => s.expectedDeliveryDate === dateStr && s.deliveryStatus !== 'CANCELLED')
              .reduce((sum, s) => sum + (s.promisedQty || 0), 0);

            rollingStock += arrivalsToday;
            rollingStock -= dailyBurn;

            if (rollingStock < 0 && !stockoutFound) {
              const dayName = dayNames[dayOfWeek] || 'Mid-Week';
              stoppageDay = `Day ${workDayIdx} (${dayName}, ${dateStr.slice(5)}) - Shift 1`;
              stockoutFound = true;
              break;
            }
          }
          curD.setDate(curD.getDate() + 1);
        }

        if (!stockoutFound && availableFreeStock <= 0 && scheduledInward === 0) {
          stoppageDay = `Day 1 (${currentWeek.startDate.slice(5)}) - Shift 1`;
        }
      } else if (dailyBurn > 0) {
        const daysCovered = Math.floor(availableFreeStock / dailyBurn);
        const stopDayNum = Math.max(1, Math.min(workingDays, daysCovered + 1));
        const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = dayNames[stopDayNum - 1] || 'Mid-Week';
        stoppageDay = `Day ${stopDayNum} (${dayName}) - Shift 1`;
      }

      rows.push({
        componentCode: compCode,
        componentDescription: firstBom.componentDescription,
        category,
        uom,
        storageLocation,
        availableFreeStock,
        requirementQty: currentWeekGrossReq,
        scheduledDeliveriesQty: scheduledInward,
        shortageQty: deficitQty,
        stoppageDay,
        stockoutWeekLabel: currentWeek.weekLabel,
        impactedFGs,
        vendorName,
        vendorCode,
        vendorCity,
        buyerName,
        buyerEmail
      });
    } else {
      let totalMonthEndGrossReq = 0;
      const perWeekCompReq: Record<string, number> = {};

      remainingWeeks.forEach((w) => {
        let wReq = 0;
        relevantBoms.forEach((bom) => {
          const fgInfo = fgGrossTargets.get(bom.fgCode);
          if (fgInfo) {
            const fgWTarget = fgInfo.perWeekGrossTarget[w.id] || 0;
            wReq += Math.round(fgWTarget * bom.qty);
          }
        });
        perWeekCompReq[w.id] = wReq;
        totalMonthEndGrossReq += wReq;
      });

      if (totalMonthEndGrossReq === 0) return;

      const monthEndSchedules = vendorDeliverySchedules.filter((s) => {
        const matchComp = s.componentCode === compCode;
        const matchDateRange =
          s.expectedDeliveryDate >= currentWeek.startDate &&
          s.expectedDeliveryDate <= lastWeekInMonth.endDate;
        const matchWeekId = remainingWeeks.some((w) => w.id === s.weekId);
        return matchComp && (matchDateRange || matchWeekId);
      });

      const totalMonthEndInward = monthEndSchedules.reduce((sum, s) => sum + s.promisedQty, 0);
      const totalMonthEndSupply = availableFreeStock + totalMonthEndInward;
      const monthEndDeficitQty = Math.max(0, totalMonthEndGrossReq - totalMonthEndSupply);

      let rolling = availableFreeStock;
      let stockoutWeek = '';
      let earliestStoppage = '';

      remainingWeeks.forEach((w) => {
        const wReq = perWeekCompReq[w.id] || 0;
        const wInward = monthEndSchedules
          .filter((s) => s.weekId === w.id || (s.expectedDeliveryDate >= w.startDate && s.expectedDeliveryDate <= w.endDate))
          .reduce((sum, s) => sum + s.promisedQty, 0);

        if (rolling + wInward < wReq && !stockoutWeek) {
          stockoutWeek = w.weekLabel;
          if (w.weekNo === currentWeek.weekNo) {
            const dailyBurn = wReq / (w.workingDays || 6);
            const daysCovered = dailyBurn > 0 ? Math.floor(rolling / dailyBurn) : 0;
            const stopDayNum = Math.max(1, Math.min(w.workingDays || 6, daysCovered + 1));
            const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const dayName = dayNames[stopDayNum - 1] || 'Mid-Week';
            earliestStoppage = `Week 2: Day ${stopDayNum} (${dayName})`;
          } else {
            earliestStoppage = `${w.weekLabel} (${w.startDate}) - Shift 1`;
          }
        }

        rolling = rolling + wInward - wReq;
      });

      const isShortage = monthEndDeficitQty > 0 || stockoutWeek !== '' || rolling < 0;
      if (!isShortage) return;

      rows.push({
        componentCode: compCode,
        componentDescription: firstBom.componentDescription,
        category,
        uom,
        storageLocation,
        availableFreeStock,
        requirementQty: totalMonthEndGrossReq,
        scheduledDeliveriesQty: totalMonthEndInward,
        shortageQty: monthEndDeficitQty > 0 ? monthEndDeficitQty : Math.abs(rolling),
        stoppageDay: earliestStoppage || `Month-End Deficit (${lastWeekInMonth.weekLabel})`,
        stockoutWeekLabel: stockoutWeek || lastWeekInMonth.weekLabel,
        impactedFGs,
        vendorName,
        vendorCode,
        vendorCity,
        buyerName,
        buyerEmail
      });
    }
  });

  return rows.sort((a, b) => b.shortageQty - a.shortageQty);
}

export function exportOnePagerCsv(
  displayedRows: ShortageTableRow[],
  horizon: 'CURRENT_WEEK' | 'EXTEND_MONTH_END'
) {
  const scopeLabel = horizon === 'CURRENT_WEEK' ? 'Current_Week_2' : 'Extended_Till_Month_End';
  const headers = [
    '#',
    'Part Number',
    'Description',
    'Category',
    'UOM',
    'Free Stock (MB52)',
    horizon === 'CURRENT_WEEK' ? 'Week Requirement' : 'Month-End Requirement (W2-W4)',
    horizon === 'CURRENT_WEEK' ? 'Scheduled Deliveries' : 'Month-End Deliveries (W2-W4)',
    'Shortage Qty',
    'Estimated Stoppage',
    'Stockout Horizon',
    'Impacted FG & Lines',
    'Vendor / Supplier',
    'Vendor Code',
    'Category Buyer'
  ];

  const rows = displayedRows.map((item, idx) => {
    const fgs = item.impactedFGs.map((fg) => `${fg.fgCode} [${fg.line}]`).join('; ');
    return [
      idx + 1,
      `"${item.componentCode}"`,
      `"${item.componentDescription}"`,
      `"${item.category}"`,
      item.uom,
      item.availableFreeStock,
      item.requirementQty,
      item.scheduledDeliveriesQty,
      -item.shortageQty,
      `"${item.stoppageDay}"`,
      `"${item.stockoutWeekLabel || ''}"`,
      `"${fgs}"`,
      `"${item.vendorName}"`,
      `"${item.vendorCode}"`,
      `"${item.buyerName}"`
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Critical_Material_Shortages_${scopeLabel}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
