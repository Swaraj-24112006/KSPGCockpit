import { LucideIcon } from 'lucide-react';
import {
  MonthlyPlanItem,
  WeekDefinition,
  BOMItem,
  VendorBuyerItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  MondayReviewActionItem,
  FGPlanFreezeItem,
  PlanFreezeStatus,
  MondayReviewStatus,
  MondayReviewIssueType,
  LineCapacityWeekResult,
  UserRole
} from '../../types';

export interface MondayReviewCockpitProps {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  onUpdateVendorDeliverySchedules: (schedules: VendorDeliverySchedule[]) => void;
  mondayReviewActions: MondayReviewActionItem[];
  onUpdateMondayReviewActions: (actions: MondayReviewActionItem[]) => void;
  planFreezeList: FGPlanFreezeItem[];
  onUpdatePlanFreezeList: (freezeList: FGPlanFreezeItem[]) => void;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  onUpdateDeliveryScheduleChangeLogs: (logs: VendorDeliveryScheduleChangeLog[]) => void;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  currentRole?: UserRole;
  onSelectRole?: (role: UserRole) => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  openingStockDate?: string;
  selectedWeekId?: string;
  onSelectWeek?: (weekId: string) => void;
  onToday?: () => void;
  capacityResult?: LineCapacityWeekResult;
  overThreeShiftsCount?: number;
  canManageLineCapacity?: boolean;
  onToggleSunday?: (lineName: string, enabled: boolean) => Promise<void>;
  togglingLine?: string | null;
  onNavigateToCapacityHeatmap?: () => void;
}

export type CriticalityFilterType =
  | 'ALL'
  | 'CRITICAL_ONLY'
  | 'NEXT_WEEK_RISK'
  | 'FORWARD_HORIZON'
  | 'INADEQUATE_ONLY'
  | 'READY_ONLY'
  | 'FROZEN_ONLY'
  | 'ESCALATIONS_ONLY';

export type HorizonFilterType = 'CURRENT_WEEK' | 'NEXT_WEEK_AT_RISK' | 'ALL_WEEKS';

export type ComponentSubTabType = 'GANTT' | 'SCHEDULES' | 'STOCK_EQUATION';

export interface ActionFormData {
  fgCode: string;
  componentCode: string;
  issueType: MondayReviewIssueType;
  description: string;
  impactSummary: string;
  status: MondayReviewStatus;
  resolutionNotes: string;
  agreedAction: string;
  assignedOwner: string;
  targetResolutionDate: string;
  escalatedTo: string;
}

export interface DeliveryFormData {
  scheduleRefId: string;
  componentCode: string;
  componentDescription: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  expectedDeliveryDate: string;
  weekId: string;
  promisedQty: number;
  carrierOrTracking: string;
  deliveryStatus: 'CONFIRMED_ON_TRACK' | 'IN_TRANSIT' | 'PARTIAL_PROMISE' | 'DELAYED_AT_RISK' | 'CRITICAL_NO_PO';
  notes: string;
  plannerName: string;
  reasonForChange: string;
}

export interface FreezeTargetFG {
  fgCode: string;
  fgDescription: string;
  grossTarget: number;
  currentStatus: PlanFreezeStatus;
}

export interface CommonPartSummary {
  componentCode: string;
  componentDescription: string;
  category: string;
  uom: string;
  totalStock: number;
  sharedInFGs: { fgCode: string; fgDescription: string; usagePerFG: number }[];
  reservations: { fgCode: string; fgDescription: string; reservedQty: number }[];
}

export interface RoleTaskItem {
  id: string;
  priority: string;
  priorityColor: 'amber' | 'rose' | 'purple' | 'blue' | 'emerald';
  metric: string;
  title: string;
  description: string;
  actionLabel: string;
  actionDisabled: boolean;
  onAction: () => void;
  icon: LucideIcon;
}

export const createInitialActionFormData = (date: string): ActionFormData => ({
  fgCode: '',
  componentCode: '',
  issueType: 'RM_SHORTAGE',
  description: '',
  impactSummary: '',
  status: 'AMICABLE_SOLUTION_AGREED',
  resolutionNotes: '',
  agreedAction: '',
  assignedOwner: 'Rajesh Kumar (Buyer)',
  targetResolutionDate: date,
  escalatedTo: ''
});

export const createInitialDeliveryFormData = (date: string, weekId: string): DeliveryFormData => ({
  scheduleRefId: '',
  componentCode: '',
  componentDescription: '',
  vendorCode: '',
  vendorName: '',
  buyerName: '',
  expectedDeliveryDate: date,
  weekId,
  promisedQty: 1000,
  carrierOrTracking: 'Direct Truck Delivery',
  deliveryStatus: 'CONFIRMED_ON_TRACK',
  notes: '',
  plannerName: 'Vikram Mehta (Supply Planner)',
  reasonForChange: 'Vendor expedited delivery batch to support weekly assembly line plan.'
});
