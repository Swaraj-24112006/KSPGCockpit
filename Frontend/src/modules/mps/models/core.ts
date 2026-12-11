export type UserRole =
  | 'demand_planner'
  | 'supply_planner'
  | 'production'
  | 'management';

export interface UserRoleDefinition {
  id: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  badgeBg: string;
}

export const USER_ROLES: UserRoleDefinition[] = [
  {
    id: 'demand_planner',
    label: 'Demand Planner',
    shortLabel: 'Demand',
    description: 'Configure monthly week calendars, upload monthly customer FG plans & review weekly prorated requirements.',
    color: 'blue',
    badgeBg: 'bg-blue-600 text-white'
  },
  {
    id: 'supply_planner',
    label: 'Supply / Buyer',
    shortLabel: 'Buyer',
    description: 'Maintain vendor-buyer mappings, review RM/PM gross requirements against stock, and track MB51 inward receipts.',
    color: 'amber',
    badgeBg: 'bg-amber-600 text-white'
  },
  {
    id: 'production',
    label: 'Production & Shop Floor',
    shortLabel: 'Production',
    description: 'Monitor weekly FG plan vs actual 101 production receipts and track finished goods dispatches.',
    color: 'emerald',
    badgeBg: 'bg-emerald-600 text-white'
  },
  {
    id: 'management',
    label: 'Plant Management',
    shortLabel: 'Management',
    description: 'Executive visibility into FG fulfillment, RM shortages by Buyer, and end-to-end supply chain health.',
    color: 'purple',
    badgeBg: 'bg-purple-600 text-white'
  }
];

export interface BOMItem {
  id: string;
  fgCode: string;
  fgDescription: string;
  componentCode: string;
  componentDescription: string;
  qty: number;
  uom: string;
  category: 'RM' | 'PM';
  miniFactory?: string;
  line?: string;
}

export interface VendorBuyerItem {
  id: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  buyerEmail?: string;
  buyerPhone?: string;
  category: 'RM' | 'PM';
  suppliedComponents: string[];
  leadTimeDays: number;
  city?: string;
  gstNo?: string;
}

export interface WeekDefinition {
  id: string;
  month: string;
  weekNo: number;
  weekLabel: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  holidayDays?: number;
  workingDays?: number;
  monthWeight?: number;
}

export interface MonthlyPlanItem {
  id: string;
  fgCode: string;
  fgDescription: string;
  customerName?: string;
  month: string;
  monthlyTarget: number;
  uom: string;
  weeklyBreakdown: Record<string, number>;
  customNotes?: string;
}

export type MB51Classification =
  | 'FG_PRODUCTION_RECEIPT'
  | 'RMPM_RECEIPT'
  | 'FG_DISPATCH'
  | 'OTHER';

export interface MB51TransactionItem {
  id: string;
  materialDocument: string;
  postingDate: string;
  movementType: string;
  partNumber: string;
  materialDescription: string;
  quantity: number;
  uom: string;
  storageLocation: string;
  plant?: string;
  vendorOrCustomer?: string;
  poOrOrderNumber?: string;
  classification: MB51Classification;
  weekId?: string;
  isReadOnly?: boolean;
}

export interface StockReportItem {
  id: string;
  partNumber: string;
  materialDescription: string;
  materialType: 'FG' | 'RM' | 'PM';
  unrestrictedStock: number;
  inQualityInsp: number;
  blocked: number;
  storageLocation: string;
  uom: string;
  safetyStock: number;
  plant: string;
  lastUpdated?: string;
  stockDate?: string;
  uploadDate?: string;
  isReadOnly?: boolean;
  isPreviousUpload?: boolean;
}

export interface FGWeeklyCoverageSummary {
  fgCode: string;
  fgDescription: string;
  customerName?: string;
  startingStock: number;
  monthlyPlanTarget: number;
  weeks: {
    weekId: string;
    weekNo: number;
    weekLabel: string;
    daysCount: number;
    planTarget: number;
    actualProductionReceipt: number;
    variance: number;
    actualDispatch: number;
    closingStock: number;
    openingStock?: number;
  }[];
  totalActualProduction: number;
  totalActualDispatch: number;
  overallAchievementRate: number;
  openingStockDate?: string;
}

export interface RMWeeklyRequirementSummary {
  componentCode: string;
  componentDescription: string;
  category: 'RM' | 'PM';
  uom: string;
  buyerName: string;
  vendorName: string;
  vendorCode: string;
  leadTimeDays: number;
  currentStock: number;
  safetyStock: number;
  usedInFGs: { fgCode: string; fgDescription: string; usagePerFG: number }[];
  weeks: {
    weekId: string;
    weekNo: number;
    weekLabel: string;
    grossRequirement: number;
    actualInwardReceipt: number;
    scheduledDeliveryQty?: number;
    totalInwardSupply?: number;
    projectedStock: number;
    deficit: number;
    status: 'OK' | 'WARNING' | 'SHORTAGE';
    currentStock?: number;
    safetyStock?: number;
  }[];
  totalGrossRequirement: number;
  totalInwardReceived: number;
  totalScheduledDelivery?: number;
  overallStatus: 'OK' | 'WARNING' | 'SHORTAGE';
  maxShortageQty: number;
  openingStockDate?: string;
}
