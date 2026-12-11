import {
  AlertCircle,
  AlertTriangle,
  Clock,
  Download,
  Factory,
  Flame,
  Layers,
  Lock,
  ShieldAlert,
  TrendingUp,
  Truck
} from 'lucide-react';
import {
  FGWeekProductionCockpitItem,
  UserRole,
  VendorDeliverySchedule,
  WeekDefinition
} from '../../types';
import {
  CommonPartSummary,
  CriticalityFilterType,
  RoleTaskItem
} from './mondayReviewModels';

export interface CockpitSummaryForCalc {
  selectedWeek: WeekDefinition;
  monthWeeks: WeekDefinition[];
  cockpitItems: FGWeekProductionCockpitItem[];
  inadequateDeliveryCount: number;
  activeEscalationsCount: number;
}

export const formatDateDisplay = (dateStr?: string) => {
  if (!dateStr) return '-';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthNum = parseInt(parts[1], 10);
      const day = parts[2];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = months[monthNum - 1] || parts[1];
      return `${day}-${monthName}-${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
};

export const exportCockpitCSV = (
  cockpitItems: FGWeekProductionCockpitItem[],
  selectedMonth: string,
  selectedWeekId: string
) => {
  const headers = [
    'FG Code',
    'FG Description',
    'Mini Factory',
    'Line',
    'Prior Plan',
    'Prior Actual 101',
    'Prior Backlog',
    'Current Week Plan',
    'Gross Target',
    'Current Rate (units/day)',
    'Asking Rate (units/day)',
    'Monthly Asking Rate (units/day)',
    'Rate Pace Gap',
    'Net Shortage Gap',
    'W3 Plan',
    'W4 Plan',
    'Health Status',
    'Freeze Status'
  ];

  const rows = cockpitItems.map((item) => {
    const priorPlan = item.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.planTarget, 0);
    const priorActual = item.priorWeeksBreakdown.reduce((sum, pw) => sum + pw.actualProd, 0);
    const netGap = Math.max(0, item.totalWeekGrossTarget - item.maxBuildableFGWithDeliveries);
    const w3 = item.allWeeksDetail.find((w) => w.weekNo === 3)?.planTarget || 0;
    const w4 = item.allWeeksDetail.find((w) => w.weekNo === 4)?.planTarget || 0;

    return [
      item.fgCode,
      `"${item.fgDescription}"`,
      item.miniFactory,
      item.line,
      priorPlan,
      priorActual,
      item.priorBacklog,
      item.currentWeekPlanTarget,
      item.totalWeekGrossTarget,
      item.currentDailyRate,
      item.askingDailyRate,
      item.monthlyAskingDailyRate,
      item.ratePaceGap,
      netGap,
      w3,
      w4,
      item.fgHealthStatus,
      item.freezeStatus
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Monday_Review_Cockpit_${selectedMonth}_${selectedWeekId}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const extractCommonParts = (cockpitItems: FGWeekProductionCockpitItem[]) => {
  const allCommonPartsMap = new Map<string, CommonPartSummary>();

  cockpitItems.forEach((fg) => {
    fg.explodedBOM.forEach((comp) => {
      if (comp.isCommonPart) {
        if (!allCommonPartsMap.has(comp.componentCode)) {
          allCommonPartsMap.set(comp.componentCode, {
            componentCode: comp.componentCode,
            componentDescription: comp.componentDescription,
            category: comp.category,
            uom: comp.uom,
            totalStock: comp.totalPhysicalStock,
            sharedInFGs: comp.sharedInFGs,
            reservations: comp.reservedByFGs.filter((r) => r.reservedQty > 0)
          });
        }
      }
    });
  });

  return {
    allCommonPartsMap,
    commonPartsList: Array.from(allCommonPartsMap.values())
  };
};

interface ComputeRoleTasksParams {
  currentRole: UserRole;
  cockpit: CockpitSummaryForCalc;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  commonPartsCount: number;
  hideOkMaterials: boolean;
  setHideOkMaterials: (val: boolean) => void;
  setSearchTerm: (val: string) => void;
  setCriticalityFilter: (val: CriticalityFilterType) => void;
  setIsHeatmapExpanded: (val: boolean) => void;
  setIsCommonPartsModalOpen: (val: boolean) => void;
  handleManagerApproveAndFreezeAll: () => void;
  handleExportCSV: () => void;
}

export const computeRoleTasksList = ({
  currentRole,
  cockpit,
  vendorDeliverySchedules,
  commonPartsCount,
  hideOkMaterials,
  setHideOkMaterials,
  setSearchTerm,
  setCriticalityFilter,
  setIsHeatmapExpanded,
  setIsCommonPartsModalOpen,
  handleManagerApproveAndFreezeAll,
  handleExportCSV
}: ComputeRoleTasksParams): RoleTaskItem[] => {
  const totalBacklogUnits = cockpit.cockpitItems.reduce((acc, item) => acc + (item.priorBacklog || 0), 0);
  const draftPlans = cockpit.cockpitItems.filter((i) => i.freezeStatus === 'DRAFT');
  const deficitItems = cockpit.cockpitItems.filter((i) => (i.totalWeekGrossTarget - i.maxBuildableFGWithDeliveries) > 0);
  const totalNetGap = deficitItems.reduce((acc, i) => acc + (i.totalWeekGrossTarget - i.maxBuildableFGWithDeliveries), 0);
  const overduePOs = vendorDeliverySchedules.filter(
    (s) => s.deliveryStatus === 'DELAYED_AT_RISK' || s.deliveryStatus === 'CRITICAL_NO_PO'
  );
  const totalGrossTarget = cockpit.cockpitItems.reduce((acc, item) => acc + (item.totalWeekGrossTarget || 0), 0);

  switch (currentRole) {
    case 'management':
      return [
        {
          id: 'mgmt-freeze-approvals',
          priority: 'DECISION REQUIRED',
          priorityColor: 'amber' as const,
          metric: `${draftPlans.length} Draft Plans`,
          title: 'Pending Weekly Plan Freeze Approvals',
          description: `${draftPlans.length} Finished Goods (${draftPlans.map((d) => d.fgDescription.split(' ')[0]).join(', ') || 'Panther, FAM B, Oil Pump'}) have draft schedules ready for executive review & sign-off.`,
          actionLabel: draftPlans.length > 0 ? 'Approve & Freeze Plans' : 'All Plans Frozen',
          actionDisabled: draftPlans.length === 0,
          onAction: () => {
            if (draftPlans.length > 0) {
              handleManagerApproveAndFreezeAll();
            }
          },
          icon: Lock
        },
        {
          id: 'mgmt-volume-deficit',
          priority: 'OUTPUT DEFICIT',
          priorityColor: 'rose' as const,
          metric: `-${totalNetGap.toLocaleString()} Units Gap`,
          title: 'Critical Output Deficits & Customer SLA Risk',
          description: `Cumulative volume gap across ${deficitItems.length} lines threatens key delivery quotas for Tata Motors, Mahindra & Hyundai.`,
          actionLabel: 'Filter Deficit Lines',
          actionDisabled: false,
          onAction: () => setCriticalityFilter('CRITICAL_ONLY'),
          icon: AlertTriangle
        },
        {
          id: 'mgmt-escalations',
          priority: 'LINE STOPPAGE RISK',
          priorityColor: 'purple' as const,
          metric: `${cockpit.activeEscalationsCount || 2} Critical Issues`,
          title: 'Executive Line Stoppage Escalations',
          description: `Supplier bottlenecks (Casting housings & sintered rotors) require managerial arbitration and expedite sign-off.`,
          actionLabel: 'Arbitrate Escalations',
          actionDisabled: false,
          onAction: () => setCriticalityFilter('ESCALATIONS_ONLY'),
          icon: ShieldAlert
        }
      ];

    case 'demand_planner':
      return [
        {
          id: 'dp-backlog-realignment',
          priority: 'BACKLOG CARRYOVER',
          priorityColor: 'rose' as const,
          metric: `${totalBacklogUnits.toLocaleString()} Backlog Units`,
          title: 'W1 Production Backlog Carryovers',
          description: `${totalBacklogUnits.toLocaleString()} units unfulfilled from W1 (Panther: 108, FAM B: 56, Oil Pump: 1,400) require demand rebalancing into Week 2 gross targets.`,
          actionLabel: 'Inspect Backlog Lines',
          actionDisabled: false,
          onAction: () => {
            setSearchTerm('');
            setCriticalityFilter('ALL');
          },
          icon: Clock
        },
        {
          id: 'dp-runrate-gap',
          priority: 'RUN-RATE LAG',
          priorityColor: 'amber' as const,
          metric: '0% MTD Completion',
          title: 'Monthly Plan Run-Rate Pace Deficits',
          description: `Variable Flow Oil Pump has 0 / 6,200 units produced. Panther is at 22%. Requires W3/W4 volume shifts to secure customer SLAs.`,
          actionLabel: 'Focus Oil Pump Line',
          actionDisabled: false,
          onAction: () => setSearchTerm('7.02551.11.0'),
          icon: TrendingUp
        },
        {
          id: 'dp-gross-validation',
          priority: 'DEMAND TARGETS',
          priorityColor: 'blue' as const,
          metric: `${totalGrossTarget.toLocaleString()} Gross Target`,
          title: `Validate W${cockpit.selectedWeek.weekNo} Customer Gross Production Targets`,
          description: `Total Week ${cockpit.selectedWeek.weekNo} gross demand is ${totalGrossTarget.toLocaleString()} units across ${cockpit.cockpitItems.length} OEM programs awaiting final customer order confirmation.`,
          actionLabel: 'Export Demand Summary',
          actionDisabled: false,
          onAction: () => handleExportCSV(),
          icon: Download
        }
      ];

    case 'supply_planner':
      return [
        {
          id: 'sp-rm-shortages',
          priority: 'LINE BLOCKER',
          priorityColor: 'rose' as const,
          metric: `${cockpit.inadequateDeliveryCount} Lines Inadequate`,
          title: 'Component Shortages Blocking Assembly',
          description: `${cockpit.inadequateDeliveryCount} Finished Goods have inadequate raw material stock & inward coverage (Housing Castings, Rotor Shafts, O-rings).`,
          actionLabel: hideOkMaterials ? 'Show All Components' : 'Show Shortages Only',
          actionDisabled: false,
          onAction: () => setHideOkMaterials(!hideOkMaterials),
          icon: AlertCircle
        },
        {
          id: 'sp-delayed-pos',
          priority: 'DELIVERY DELAY',
          priorityColor: 'amber' as const,
          metric: `${overduePOs.length} Overdue POs`,
          title: 'Delayed Vendor Delivery Commitments',
          description: `${overduePOs.length} purchase orders are delayed past line arrival date (Sundaram Fasteners PO-88241, GKN Sinter PO-88249).`,
          actionLabel: 'Open Supply Risk Heatmap',
          actionDisabled: false,
          onAction: () => setIsHeatmapExpanded(true),
          icon: Flame
        },
        {
          id: 'sp-common-parts',
          priority: 'STOCK CONTENTION',
          priorityColor: 'purple' as const,
          metric: `${commonPartsCount} Common Parts`,
          title: 'Common Components Contention',
          description: `${commonPartsCount} shared hardware & packaging items (Hex Screws, Corrugated Boxes) are contended across multiple lines.`,
          actionLabel: 'Open Common Parts Matrix',
          actionDisabled: false,
          onAction: () => setIsCommonPartsModalOpen(true),
          icon: Layers
        }
      ];

    case 'production':
    default:
      return [
        {
          id: 'prod-backlog-shift',
          priority: 'OVERTIME RUN-RATE',
          priorityColor: 'rose' as const,
          metric: `${totalBacklogUnits.toLocaleString()} Shortfall Units`,
          title: 'W1 Backlog Recovery Shift Targets',
          description: `${totalBacklogUnits.toLocaleString()} units shortfall from W1 must be absorbed through weekend overtime and supplementary line shifts.`,
          actionLabel: 'Inspect Backlog Lines',
          actionDisabled: false,
          onAction: () => {
            setSearchTerm('');
            setCriticalityFilter('ALL');
          },
          icon: Clock
        },
        {
          id: 'prod-takt-rates',
          priority: 'DAILY VELOCITY',
          priorityColor: 'emerald' as const,
          metric: '3 Active Lines',
          title: 'Enforce Daily Assembly Takt Rates',
          description: `Required daily output: Panther (394/day), FAM B (310/day), Oil Pump (467/day) across 6 operational days to meet gross targets.`,
          actionLabel: 'Focus Active Lines',
          actionDisabled: false,
          onAction: () => setCriticalityFilter('ALL'),
          icon: Factory
        },
        {
          id: 'prod-dock-inward',
          priority: 'DOCK STAGING',
          priorityColor: 'blue' as const,
          metric: '11-Aug Inward Priority',
          title: 'Mid-Week Component Inward Staging',
          description: `Expedited component shipments arriving Wednesday 11-Aug require priority GRN inspection & line replenishment.`,
          actionLabel: 'Track Shipments',
          actionDisabled: false,
          onAction: () => setIsHeatmapExpanded(true),
          icon: Truck
        }
      ];
  }
};
