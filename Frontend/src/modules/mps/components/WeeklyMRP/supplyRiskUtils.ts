import {
  VendorDeliverySchedule,
  VendorBuyerItem,
  BOMItem,
  MonthlyPlanItem,
  WeekDefinition,
  StockReportItem,
  FGPlanFreezeItem
} from '../../types';
import { getCurrentISODate } from '../../utils/dateUtils';

export type RiskTier = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface VendorRiskData {
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  buyerEmail?: string;
  category: string;
  city?: string;
  leadTimeDays: number;
  totalSchedules: number;
  overdueSchedulesCount: number;
  inTransitCount: number;
  onTrackCount: number;
  totalPromisedQty: number;
  totalOverdueQty: number;
  maxDaysOverdue: number;
  overdueSchedules: (VendorDeliverySchedule & {
    componentDescription?: string;
    delayDays: number;
  })[];
  allSchedules: (VendorDeliverySchedule & {
    componentDescription?: string;
    delayDays: number;
  })[];
  suppliedComponents: string[];
  impactedFGs: {
    fgCode: string;
    fgDescription: string;
    line: string;
    isFrozen: boolean;
  }[];
  riskScore: number;
  riskTier: RiskTier;
  riskReasons: string[];
}

export function getTierBadgeStyle(tier: RiskTier) {
  switch (tier) {
    case 'CRITICAL':
      return 'bg-rose-100 text-rose-800 border-rose-300';
    case 'HIGH':
      return 'bg-orange-100 text-orange-800 border-orange-300';
    case 'MEDIUM':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'LOW':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  }
}

export function getHeatmapCardStyle(tier: RiskTier, isSelected: boolean) {
  const base = 'transition-all duration-200 rounded-lg border p-3.5 relative overflow-hidden flex flex-col justify-between';
  if (isSelected) {
    return `${base} ring-2 ring-indigo-600 shadow-md bg-indigo-50/40 border-indigo-300`;
  }
  switch (tier) {
    case 'CRITICAL':
      return `${base} bg-rose-50/70 hover:bg-rose-50 border-rose-300/80 shadow-2xs hover:shadow-sm`;
    case 'HIGH':
      return `${base} bg-orange-50/60 hover:bg-orange-50 border-orange-300/80 shadow-2xs hover:shadow-sm`;
    case 'MEDIUM':
      return `${base} bg-amber-50/50 hover:bg-amber-50 border-amber-300/70 shadow-2xs hover:shadow-sm`;
    case 'LOW':
      return `${base} bg-emerald-50/40 hover:bg-emerald-50 border-emerald-300/70 shadow-2xs hover:shadow-sm`;
  }
}

export function getRiskScoreColor(score: number) {
  if (score >= 70) return 'bg-rose-600 text-white';
  if (score >= 45) return 'bg-orange-500 text-white';
  if (score >= 20) return 'bg-amber-500 text-white';
  return 'bg-emerald-600 text-white';
}

export function computeVendorRiskList(params: {
  vendorBuyers: VendorBuyerItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  boms: BOMItem[];
  monthlyPlans: MonthlyPlanItem[];
  selectedMonth: string;
  selectedWeek?: WeekDefinition;
  stockList: StockReportItem[];
  planFreezeList: FGPlanFreezeItem[];
}): VendorRiskData[] {
  const {
    vendorBuyers,
    vendorDeliverySchedules,
    boms,
    monthlyPlans,
    selectedMonth,
    selectedWeek,
    stockList,
    planFreezeList
  } = params;

  const vendorMap = new Map<string, VendorBuyerItem>();
  vendorBuyers.forEach((vb) => {
    vendorMap.set(vb.vendorCode, vb);
  });

  vendorDeliverySchedules.forEach((s) => {
    if (!vendorMap.has(s.vendorCode)) {
      vendorMap.set(s.vendorCode, {
        id: `vb-dyn-${s.vendorCode}`,
        vendorCode: s.vendorCode,
        vendorName: s.vendorName,
        buyerName: s.buyerName || 'Unassigned',
        category: 'RM',
        suppliedComponents: [s.componentCode],
        leadTimeDays: 7
      });
    }
  });

  const stockMap = new Map<string, StockReportItem>();
  stockList.forEach((st) => stockMap.set(st.partNumber, st));

  const frozenFGsSet = new Set(
    planFreezeList
      .filter((f) => f.status === 'FROZEN' && (f.month === selectedMonth || f.weekId === selectedWeek?.id))
      .map((f) => f.fgCode)
  );

  const monthPlans = monthlyPlans.filter((p) => p.month === selectedMonth);
  const referenceDateStr = selectedWeek?.startDate || getCurrentISODate();
  const referenceDate = new Date(referenceDateStr).getTime();

  const result: VendorRiskData[] = [];

  vendorMap.forEach((vb) => {
    const vendorSchedules = vendorDeliverySchedules.filter(
      (s) => s.vendorCode === vb.vendorCode || s.vendorName.toLowerCase() === vb.vendorName.toLowerCase()
    );

    const suppliedComps = Array.from(
      new Set([...(vb.suppliedComponents || []), ...vendorSchedules.map((s) => s.componentCode)])
    );

    const impactedFGsMap = new Map<
      string,
      { fgCode: string; fgDescription: string; line: string; isFrozen: boolean }
    >();

    suppliedComps.forEach((compCode) => {
      const matchingBOMs = boms.filter((b) => b.componentCode === compCode);
      matchingBOMs.forEach((bom) => {
        const plan = monthPlans.find((p) => p.fgCode === bom.fgCode);
        if (plan) {
          impactedFGsMap.set(bom.fgCode, {
            fgCode: bom.fgCode,
            fgDescription: plan.fgDescription,
            line: plan.line || 'Line 1',
            isFrozen: frozenFGsSet.has(bom.fgCode)
          });
        }
      });
    });

    const impactedFGs = Array.from(impactedFGsMap.values());
    const hasFrozenLineImpact = impactedFGs.some((fg) => fg.isFrozen);

    let totalPromisedQty = 0;
    let totalOverdueQty = 0;
    let maxDaysOverdue = 0;
    const overdueSchedules: (VendorDeliverySchedule & {
      componentDescription?: string;
      delayDays: number;
    })[] = [];
    const allSchedules: (VendorDeliverySchedule & {
      componentDescription?: string;
      delayDays: number;
    })[] = [];

    let inTransitCount = 0;
    let onTrackCount = 0;

    vendorSchedules.forEach((s) => {
      totalPromisedQty += s.promisedQty || 0;
      const compStock = stockMap.get(s.componentCode);
      const compDesc = compStock?.materialDescription || `Component ${s.componentCode}`;

      let delayDays = 0;
      if (s.expectedDeliveryDate) {
        const schedDate = new Date(s.expectedDeliveryDate).getTime();
        if (referenceDate > schedDate) {
          delayDays = Math.max(0, Math.round((referenceDate - schedDate) / (1000 * 60 * 60 * 24)));
        }
      }

      const isExplicitlyDelayed =
        s.deliveryStatus === 'DELAYED_AT_RISK' ||
        s.deliveryStatus === 'CANCELLED' ||
        s.deliveryStatus === 'CRITICAL_NO_PO';

      const isLateDate =
        delayDays > 0 &&
        s.deliveryStatus !== 'CONFIRMED_ON_TRACK' &&
        s.deliveryStatus !== 'IN_TRANSIT';

      const isCriticalOverdue = isExplicitlyDelayed || isLateDate || (s.notes && s.notes.toLowerCase().includes('delay'));

      const enrichedSchedule = {
        ...s,
        componentDescription: compDesc,
        delayDays: isCriticalOverdue ? Math.max(delayDays, 3) : delayDays
      };

      allSchedules.push(enrichedSchedule);

      if (isCriticalOverdue) {
        overdueSchedules.push(enrichedSchedule);
        totalOverdueQty += s.promisedQty || 0;
        maxDaysOverdue = Math.max(maxDaysOverdue, enrichedSchedule.delayDays);
      } else if (s.deliveryStatus === 'IN_TRANSIT') {
        inTransitCount++;
      } else {
        onTrackCount++;
      }
    });

    const overdueCount = overdueSchedules.length;
    const totalCount = vendorSchedules.length;

    let riskScore = 0;
    const riskReasons: string[] = [];

    if (overdueCount > 0) {
      riskScore += overdueCount * 30;
      riskReasons.push(`${overdueCount} Delivery Schedule(s) Overdue/Delayed`);
    }

    if (maxDaysOverdue > 0) {
      riskScore += Math.min(25, maxDaysOverdue * 5);
      riskReasons.push(`Up to ${maxDaysOverdue} Days Delay Past Commitment`);
    }

    if (hasFrozenLineImpact) {
      riskScore += 20;
      riskReasons.push('Direct Impact on Frozen Production Line');
    }

    if (inTransitCount > 0 && overdueCount === 0) {
      riskScore += inTransitCount * 12;
      riskReasons.push(`${inTransitCount} In-Transit Shipments Monitoring Required`);
    }

    if (totalCount === 0) {
      riskScore += 15;
      riskReasons.push('No Active Delivery Commitments Logged');
    }

    riskScore = Math.min(100, Math.max(0, riskScore));

    let riskTier: RiskTier = 'LOW';
    if (overdueCount >= 2 || riskScore >= 70) {
      riskTier = 'CRITICAL';
    } else if (overdueCount === 1 || riskScore >= 45) {
      riskTier = 'HIGH';
    } else if (inTransitCount > 0 || riskScore >= 20) {
      riskTier = 'MEDIUM';
    } else {
      riskTier = 'LOW';
    }

    result.push({
      vendorCode: vb.vendorCode,
      vendorName: vb.vendorName,
      buyerName: vb.buyerName,
      buyerEmail: vb.buyerEmail,
      category: vb.category,
      city: vb.city,
      leadTimeDays: vb.leadTimeDays,
      totalSchedules: totalCount,
      overdueSchedulesCount: overdueCount,
      inTransitCount,
      onTrackCount,
      totalPromisedQty,
      totalOverdueQty,
      maxDaysOverdue,
      overdueSchedules,
      allSchedules,
      suppliedComponents: suppliedComps,
      impactedFGs,
      riskScore,
      riskTier,
      riskReasons
    });
  });

  return result.sort((a, b) => {
    if (b.overdueSchedulesCount !== a.overdueSchedulesCount) {
      return b.overdueSchedulesCount - a.overdueSchedulesCount;
    }
    if (b.riskScore !== a.riskScore) {
      return b.riskScore - a.riskScore;
    }
    return a.vendorName.localeCompare(b.vendorName);
  });
}
