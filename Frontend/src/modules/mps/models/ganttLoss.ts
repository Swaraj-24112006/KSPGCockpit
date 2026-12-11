import type { DeliveryCommitmentStatus } from './cockpit';

export type BOMGanttDayStatus = 'SAFE' | 'WARNING' | 'CRITICAL_STOPPAGE' | 'FROZEN';

export interface BOMGanttDayDelivery {
  scheduleId?: string;
  poNumber: string;
  vendorName: string;
  vendorCode?: string;
  buyerName?: string;
  qty: number;
  deliveryStatus: DeliveryCommitmentStatus;
  notes?: string;
}

export interface BOMGanttDaySimulation {
  date: string;
  dayLabel: string;
  dayOfWeek: string;
  dayIndex: number;
  isWorkingDay: boolean;
  dailyFgPlan: number;
  dailyReq: number;
  openingStock: number;
  startingStock: number;
  inwardDeliveries: BOMGanttDayDelivery[];
  totalInwardToday: number;
  stockAfterInward: number;
  endingStock: number;
  deficitToday: number;
  isStockout: boolean;
  status: BOMGanttDayStatus;
  productionCapacityPct: number;
  supportedFgUnitsToday: number;
  isFrozen?: boolean;
  isEffectiveStockDate?: boolean;
}

export interface BOMGanttCriticalPathInfo {
  isCriticalPath: boolean;
  slackDays: number;
  criticalDays: string[];
  gatingDeliveryDates: string[];
  impactOnFinalDelivery: string;
  delayInFgDays: number;
  recommendedExpediteDate?: string;
  criticalChainSummary: string;
}

export interface BOMGanttTimelineResult {
  componentCode: string;
  componentDescription: string;
  fgCode: string;
  fgDescription: string;
  uom: string;
  bomQty: number;
  initialStock: number;
  safetyStock: number;
  totalPeriodRequirement: number;
  totalInwardScheduled: number;
  days: BOMGanttDaySimulation[];
  isFeasible: boolean;
  firstStockoutDate?: string;
  stockoutDaysCount: number;
  criticalPath?: BOMGanttCriticalPathInfo;
  arrivalEvaluation: {
    primaryArrivalDate?: string;
    primaryArrivalQty?: number;
    arrivalStatus: 'ON_TIME_SAFE' | 'ARRIVES_AFTER_STOCKOUT' | 'INSUFFICIENT_QTY' | 'NO_SCHEDULE';
    message: string;
    stockoutDate?: string;
    daysDelayed?: number;
  };
}

export interface ImpactedFGProgram {
  fgCode: string;
  fgDescription: string;
  customerName: string;
  line: string;
  miniFactory: string;
  bomUsageQty: number;
  uom: string;
  unitPriceINR: number;
  weekGrossTarget: number;
  maxBuildableWithStock: number;
  maxBuildableWithDeliveries: number;
  productionLossUnits: number;
  financialLossINR: number;
  stoppageDayEstimate: string;
  stoppageHoursAtRisk: number;
  stockoutDeficitForThisFG: number;
}

export interface ManagementCriticalLossItem {
  id: string;
  componentCode: string;
  componentDescription: string;
  category: 'RM' | 'PM';
  categorySubtype: string;
  uom: string;
  storageLocation: string;
  currentPhysicalStock: number;
  reservedStock: number;
  availableFreeStock: number;
  scheduledDeliveriesQty: number;
  totalAvailableSupply: number;
  totalGrossRequiredQty: number;
  netDeficitQty: number;
  safetyStock: number;
  coverageDays: number;
  vendorCode: string;
  vendorName: string;
  vendorCity?: string;
  buyerName: string;
  buyerEmail?: string;
  buyerPhone?: string;
  leadTimeDays: number;
  activeDeliverySchedules: {
    id: string;
    poNumber: string;
    expectedDeliveryDate: string;
    promisedQty: number;
    deliveryStatus: DeliveryCommitmentStatus;
    carrierOrTracking?: string;
  }[];
  deliveryStatusRating: 'NO_PO_ISSUED' | 'DELAYED_AT_RISK' | 'INSUFFICIENT_PROMISE' | 'CONFIRMED_ON_TRACK';
  impactedFGs: ImpactedFGProgram[];
  totalProductionLossFGUnits: number;
  totalFinancialLossINR: number;
  worstStoppageDay: string;
  totalShiftsAtRisk: number;
  criticalityLevel: 'SEVEREST_IMMEDIATE_STOPPAGE' | 'HIGH_PRODUCTION_LOSS' | 'MODERATE_RISK';
  rootCauseCategory: 'VENDOR_TOOLING_BREAKDOWN' | 'RAW_MATERIAL_SUPPLY_DELAY' | 'CUSTOMS_IMPORT_HOLD' | 'PURCHASING_PO_DELAY' | 'QUALITY_REJECTION_BATCH';
  rootCauseDescription: string;
  recommendedActions: {
    actionType: 'EXPEDITE_AIR_FREIGHT' | 'ACTIVATE_SECOND_SOURCE' | 'DIVERT_STOCK_FROM_OTHER_LINE' | 'RESCHEDULE_LINE_VARIANTS' | 'OVERTIME_WEEKEND_RECOVERY';
    title: string;
    description: string;
    costINR: number;
    potentialUnitsRecovered: number;
    financialValueSavedINR: number;
    feasibility: 'HIGH' | 'MEDIUM' | 'REQUIRES_EXECUTIVE_APPROVAL';
  }[];
  decisionStatus: 'PENDING_EXECUTIVE_DECISION' | 'EXPEDITE_APPROVED' | 'STOCK_REALLOCATED' | 'SECOND_SOURCE_ACTIVATED' | 'LINE_RESCHEDULED';
  managementNotes?: string;
  actionOwner?: string;
  targetResolutionDate?: string;
}
