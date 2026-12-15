import type { UserRole, WeekDefinition } from './core';

export type DeliveryCommitmentStatus =
  | 'CONFIRMED_ON_TRACK'
  | 'IN_TRANSIT'
  | 'PARTIAL_PROMISE'
  | 'DELAYED_AT_RISK'
  | 'CANCELLED'
  | 'CRITICAL_NO_PO';

export interface VendorDeliverySchedule {
  id: string;
  poNumber: string;
  componentCode: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  expectedDeliveryDate: string;
  weekId: string;
  promisedQty: number;
  carrierOrTracking?: string;
  deliveryStatus: DeliveryCommitmentStatus;
  notes?: string;
  isReadOnly?: boolean;
}

export interface VendorDeliveryScheduleChangeLog {
  id: string;
  scheduleId: string;
  poNumber: string;
  componentCode: string;
  componentDescription?: string;
  vendorName: string;
  changedBy: string;
  changedAt: string;
  fieldChanged: string;
  oldValue: string | number;
  newValue: string | number;
  reasonForChange: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userRole: UserRole;
  userName: string;
  changeType: 'DELIVERY_SCHEDULE' | 'FG_PLAN' | 'OTHER';
  description: string;
  referenceId: string;
  reason?: string;
}

export type PlanFreezeStatus = 'DRAFT' | 'REVIEWED' | 'FROZEN';

export interface FGPlanFreezeItem {
  fgCode: string;
  month: string;
  weekId: string;
  status: PlanFreezeStatus;
  frozenAt?: string;
  frozenBy?: string;
  freezeNotes?: string;
}

export type MondayReviewStatus =
  | 'PENDING_DISCUSSION'
  | 'AMICABLE_SOLUTION_AGREED'
  | 'ESCALATED_LEVEL_1'
  | 'ESCALATED_LEVEL_2'
  | 'ESCALATED_LEVEL_3'
  | 'RESOLVED';

export type MondayReviewIssueType =
  | 'RM_SHORTAGE'
  | 'BACKLOG_RECOVERY'
  | 'VENDOR_DELAY'
  | 'CAPACITY_LINE_SPEED'
  | 'QUALITY_HOLD';

export interface MondayReviewActionItem {
  id: string;
  month: string;
  weekId: string;
  fgCode: string;
  fgDescription: string;
  componentCode?: string;
  componentDescription?: string;
  issueType: MondayReviewIssueType;
  description: string;
  impactSummary: string;
  status: MondayReviewStatus;
  resolutionNotes: string;
  agreedAction: string;
  assignedOwner: string;
  targetResolutionDate: string;
  escalatedTo?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExplodedBOMWeekDetail {
  weekId: string;
  weekNo: number;
  weekLabel: string;
  startDate?: string;
  endDate?: string;
  daysCount?: number;
  workingDays?: number;
  fgGrossTarget?: number;
  isPrior: boolean;
  isCurrent: boolean;
  isFuture: boolean;
  grossRequired: number;
  scheduledInward: number;
  projectedClosing: number;
  deficit: number;
  status: 'ADEQUATE' | 'INADEQUATE' | 'CRITICAL_NO_DELIVERY' | 'EXCESS';
  currentStock?: number;
  safetyStock?: number;
}

export interface ExplodedBOMComponentSummary {
  id: string;
  componentCode: string;
  componentDescription: string;
  category: 'RM' | 'PM';
  uom: string;
  bomQty: number;
  currentStock: number;
  safetyStock: number;
  unrestrictedStock?: number;
  inQualityInsp?: number;
  isCommonPart: boolean;
  sharedInFGsCount: number;
  sharedInFGs: { fgCode: string; fgDescription: string; usagePerFG: number }[];
  totalPhysicalStock: number;
  reservedStock: number;
  reservedByFGs: { fgCode: string; fgDescription: string; reservedQty: number; isThisFG: boolean }[];
  unreservedAvailableStock: number;
  totalRequiredForWeekWithBacklog: number;
  stockDeficit: number;
  isCriticalShortage: boolean;
  stockCoverageFgUnits: number;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  leadTimeDays: number;
  deliverySchedules: VendorDeliverySchedule[];
  totalScheduledInward: number;
  projectedStockWithDeliveries: number;
  projectedDeficitWithDeliveries: number;
  projectedCoverageFgUnits: number;
  scheduleHealth: 'ADEQUATE' | 'INADEQUATE' | 'CRITICAL_NO_DELIVERY' | 'EXCESS';
  productionImpactSummary: string;
  weekDetails: ExplodedBOMWeekDetail[];
  nextWeekNo?: number;
  nextWeekGrossReq?: number;
  nextWeekInward?: number;
  nextWeekClosingStock?: number;
  nextWeekDeficit?: number;
  hasNextWeekRisk?: boolean;
  hasForwardRisk?: boolean;
  stockDate?: string;
  uploadDate?: string;
}

export interface PreviousMonthPerformance {
  month: string;
  target: number;
  actual: number;
  achievementRate: number;
  backlogCarriedOver: number;
}

export interface FGWeekDetailSummary {
  weekId: string;
  weekNo: number;
  weekLabel: string;
  isPrior: boolean;
  isCurrent: boolean;
  isFuture: boolean;
  planTarget: number;
  actualProd: number;
  backlog: number;
  grossTarget: number;
  stockBuildable: number;
  deliveriesBuildable: number;
  gap: number;
  rmStatus: 'CLEAR' | 'CRITICAL' | 'INADEQUATE';
}

export interface FGWeekProductionCockpitItem {
  fgCode: string;
  fgDescription: string;
  customerName?: string;
  miniFactory: string;
  line: string;
  monthlyTarget: number;
  selectedWeek: WeekDefinition;
  freezeStatus: PlanFreezeStatus;
  frozenAt?: string;
  frozenBy?: string;
  freezeNotes?: string;
  previousMonthPerf: PreviousMonthPerformance;
  priorBacklog: number;
  priorWeeksBreakdown: {
    weekNo: number;
    weekLabel: string;
    planTarget: number;
    actualProd: number;
    backlog: number;
  }[];
  currentWeekPlanTarget: number;
  totalWeekGrossTarget: number;
  currentWeekActualProd: number;
  currentWeekRemainingToBuild: number;
  allWeeksDetail: FGWeekDetailSummary[];
  explodedBOM: ExplodedBOMComponentSummary[];
  criticalComponentsCount: number;
  inadequateScheduleCount: number;
  nextWeekCriticalCount?: number;
  hasNextWeekRisk?: boolean;
  nextWeekBottleneckDesc?: string;
  nextWeekNo?: number;
  maxBuildableFGWithStock: number;
  maxBuildableFGWithDeliveries: number;
  bottleneckComponentCode: string;
  bottleneckComponentDesc: string;
  fgHealthStatus: 'CRITICAL_SHORTAGE' | 'INADEQUATE_SCHEDULE' | 'SCHEDULE_ON_TRACK' | 'CLEAR_SEAMLESS';
  hasActiveEscalations: boolean;
  mondayReviewActions: MondayReviewActionItem[];
  currentDailyRate?: number;
  askingDailyRate?: number;
  monthlyAskingDailyRate?: number;
  ratePaceGap?: number;
}
