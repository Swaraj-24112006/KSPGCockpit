import type { WeekDefinition } from './core';
import type { ExplodedBOMComponentSummary, FGWeekProductionCockpitItem } from './cockpit';

export type CapacityCriticality = 'LOW' | 'MEDIUM' | 'CRITICAL';

export interface LineCapacityMasterItem {
  id: string;
  fgCode: string;
  fgDescription: string;
  miniFactory: string;
  line: string;
  uom?: string;
  isActive?: boolean;
  maxOutputPerHr: number;
  efficiency: number | null;
  effectiveEfficiency: number;
  effectiveOutputPerHr: number;
}

export interface LineCapacityConfigState {
  defaultEfficiency: number;
  defaultEfficiencyPct: number;
  hoursPerShift: number;
  shiftsPerDay: number;
  hoursPerDay: number;
  sundayToggles: Record<string, boolean>;
  sundayTogglesByWeek?: Record<string, Record<string, boolean>>;
  knownLines?: string[];
  updatedBy?: string;
  updatedAt?: string;
}

export interface LineCapacityFGLoadItem {
  fgCode: string;
  fgDescription: string;
  customerName?: string;
  miniFactory: string;
  line: string;
  planTarget: number;
  priorBacklog: number;
  grossTarget: number;
  actualProd: number;
  balanceQty: number;
  maxOutputPerHr: number;
  efficiencyPct: number;
  effectiveOutputPerHr: number;
  requiredHours: number;
  requiredShifts: number;
  hasMissingRate: boolean;
  hasMissingHeader?: boolean;
  materialLostDays: number;
  bottleneckComponentCode?: string;
  bottleneckComponentDesc?: string;
  materialReadyDate?: string;
}

export interface LineCapacityDailySlot {
  date: string;
  dayOfWeek: string;
  isSunday: boolean;
  isWorkingDay: boolean;
  allocatedHours: number;
  allocatedShifts: number;
  availableShifts: number;
  availableHours: number;
  utilizationPct: number;
}

export interface LineCapacitySummary {
  line: string;
  miniFactory: string;
  weekId: string;
  weekNo: number;
  weekLabel: string;
  sundayEnabled: boolean;
  totalCalendarDays: number;
  sundaysCount: number;
  scheduledWorkingDaysCount: number;
  materialLostDays: number;
  workingDaysCount: number;
  materialBottleneckCode?: string;
  materialBottleneckDesc?: string;
  materialReadyDate?: string;
  hoursPerShift: number;
  shiftsPerDay: number;
  availableHours: number;
  availableShifts: number;
  totalPlanTarget: number;
  totalPriorBacklog: number;
  totalGrossTarget: number;
  totalActualProd: number;
  totalBalanceQty: number;
  totalRequiredHours: number;
  totalRequiredShifts: number;
  requiredShiftsPerDay: number;
  spareHours: number;
  spareShifts: number;
  utilizationPct: number;
  criticality: CapacityCriticality;
  missingCapacityFGs: string[];
  missingHeaderFGs?: string[];
  fgItems: LineCapacityFGLoadItem[];
  dailySchedule: LineCapacityDailySlot[];
}

export interface LineCapacityWeekResult {
  month: string;
  week: WeekDefinition;
  hasDefinedWeeks?: boolean;
  capacityMasterCount?: number;
  config: LineCapacityConfigState;
  lines: LineCapacitySummary[];
  totals: {
    totalLines: number;
    totalGrossTarget: number;
    totalRequiredHours: number;
    totalAvailableHours: number;
    totalRequiredShifts: number;
    totalAvailableShifts: number;
    overallUtilizationPct: number;
    criticalLinesCount: number;
    mediumLinesCount: number;
    lowLinesCount: number;
  };
}

export type CapacityForecastSeverity = 'OK' | 'WARNING' | 'CRITICAL';

export interface CapacityForecastFGContribution {
  fgCode: string;
  fgDescription: string;
  plannedQty: number;
  effectiveOutputPerHr: number;
  requiredHours: number;
  hasMissingRate: boolean;
}

export interface CapacityForecastCell {
  line: string;
  miniFactory: string;
  weekId: string;
  month: string;
  weekNo: number;
  weekLabel: string;
  startDate: string;
  endDate: string;
  sundayEnabled: boolean;
  workingDaysCount: number;
  hoursPerShift: number;
  shiftsPerDay: number;
  plannedUnits: number;
  requiredHours: number;
  availableHours: number;
  requiredShifts: number;
  availableShifts: number;
  requiredShiftsPerDay: number;
  utilizationPct: number;
  severity: CapacityForecastSeverity;
  hasMissingRate: boolean;
  topFGs: CapacityForecastFGContribution[];
}

export interface CapacityForecastResult {
  anchorWeek: WeekDefinition;
  upcomingWeeks: WeekDefinition[];
  warningThresholdShiftsPerDay: number;
  criticalThresholdShiftsPerDay: number;
  cells: CapacityForecastCell[];
  alerts: CapacityForecastCell[];
  criticalAlertsCount: number;
  warningAlertsCount: number;
  flaggedLinesCount: number;
}
