import {
  ExplodedBOMComponentSummary,
  FGPlanFreezeItem,
  FGWeekProductionCockpitItem,
  LineCapacityFGLoadItem,
  LineCapacitySummary,
  MondayReviewActionItem,
  PlanFreezeStatus
} from '../../types';
import { normalizeCapacityLineName } from '../../utils/lineCapacityEngine';
import {
  ActionFormData,
  CriticalityFilterType,
  FreezeTargetFG,
  HorizonFilterType
} from './mondayReviewModels';

export const discoverMiniFactories = (
  cockpitItems: FGWeekProductionCockpitItem[],
  capacityLines: LineCapacitySummary[]
): string[] => {
  const discovered = Array.from(
    new Set(
      [
        ...cockpitItems.map((i) => i.miniFactory),
        ...capacityLines.map((l) => l.miniFactory)
      ]
        .map((mf) => (mf || '').trim())
        .filter(Boolean)
    )
  ).sort();

  return [
    'ALL',
    ...(discovered.length > 0
      ? discovered
      : ['Pumps_Division', 'Valves_Division', 'Oil_Systems', 'EGR_Division'])
  ];
};

export const buildCapacityLookups = (
  capacityLines: LineCapacitySummary[],
  selectedMiniFactory: string
) => {
  const filteredCapacityLines = capacityLines.filter(
    (l) => selectedMiniFactory === 'ALL' || l.miniFactory === selectedMiniFactory
  );
  const lineCapacityByName = new Map<string, LineCapacitySummary>();
  const capacityFgByCode = new Map<string, { line: LineCapacitySummary; fg: LineCapacityFGLoadItem }>();

  capacityLines.forEach((line) => {
    lineCapacityByName.set(line.line, line);
    lineCapacityByName.set(normalizeCapacityLineName(line.line), line);
    line.fgItems.forEach((fgItem) => {
      capacityFgByCode.set(fgItem.fgCode, { line, fg: fgItem });
    });
  });

  const materialDelayedLinesCount = filteredCapacityLines.filter((l) => l.materialLostDays > 0).length;
  const capacityAlertCount = filteredCapacityLines.filter(
    (l) => l.criticality === 'CRITICAL' || l.materialLostDays > 0
  ).length;

  return {
    filteredCapacityLines,
    lineCapacityByName,
    capacityFgByCode,
    materialDelayedLinesCount,
    capacityAlertCount
  };
};

interface FilterParams {
  selectedMiniFactory: string;
  horizonFilter: HorizonFilterType;
  criticalityFilter: CriticalityFilterType;
  vendorHeatmapFilter: string | null;
  searchTerm: string;
}

export const filterCockpitItems = (
  items: FGWeekProductionCockpitItem[],
  params: FilterParams
): FGWeekProductionCockpitItem[] => {
  const {
    selectedMiniFactory,
    horizonFilter,
    criticalityFilter,
    vendorHeatmapFilter,
    searchTerm
  } = params;

  return items.filter((item) => {
    if (selectedMiniFactory !== 'ALL' && item.miniFactory !== selectedMiniFactory) return false;
    if (horizonFilter === 'NEXT_WEEK_AT_RISK' && !item.hasNextWeekRisk) return false;
    if (criticalityFilter === 'CRITICAL_ONLY' && item.criticalComponentsCount === 0) return false;
    if (criticalityFilter === 'NEXT_WEEK_RISK' && !item.hasNextWeekRisk) return false;
    if (criticalityFilter === 'FORWARD_HORIZON' && !item.explodedBOM.some((b) => b.hasForwardRisk)) return false;
    if (criticalityFilter === 'INADEQUATE_ONLY' && item.fgHealthStatus !== 'INADEQUATE_SCHEDULE') return false;
    if (criticalityFilter === 'READY_ONLY' && item.fgHealthStatus !== 'CLEAR_SEAMLESS') return false;
    if (criticalityFilter === 'FROZEN_ONLY' && item.freezeStatus !== 'FROZEN') return false;
    if (criticalityFilter === 'ESCALATIONS_ONLY' && !item.hasActiveEscalations) return false;

    if (vendorHeatmapFilter) {
      const term = vendorHeatmapFilter.toLowerCase();
      const matchVendor = item.explodedBOM.some(
        (b) => b.vendorName.toLowerCase().includes(term) || b.vendorCode.toLowerCase() === term
      );
      if (!matchVendor) return false;
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchFG =
        item.fgCode.toLowerCase().includes(term) ||
        item.fgDescription.toLowerCase().includes(term) ||
        (item.customerName && item.customerName.toLowerCase().includes(term));
      const matchBOM = item.explodedBOM.some(
        (b) =>
          b.componentCode.toLowerCase().includes(term) ||
          b.componentDescription.toLowerCase().includes(term) ||
          b.vendorName.toLowerCase().includes(term) ||
          b.buyerName.toLowerCase().includes(term)
      );
      return matchFG || matchBOM;
    }

    return true;
  });
};

export const buildDiscussFormData = (
  fg: FGWeekProductionCockpitItem,
  comp: ExplodedBOMComponentSummary | undefined,
  selectedMonth: string,
  weekNo: number,
  mondayReviewActions: MondayReviewActionItem[]
): ActionFormData => {
  const existingAction = comp
    ? mondayReviewActions.find((a) => a.fgCode === fg.fgCode && a.componentCode === comp.componentCode)
    : mondayReviewActions.find((a) => a.fgCode === fg.fgCode && !a.componentCode);

  if (existingAction) {
    return {
      fgCode: fg.fgCode,
      componentCode: comp ? comp.componentCode : '',
      issueType: existingAction.issueType,
      description: existingAction.description,
      impactSummary: existingAction.impactSummary,
      status: existingAction.status,
      resolutionNotes: existingAction.resolutionNotes,
      agreedAction: existingAction.agreedAction,
      assignedOwner: existingAction.assignedOwner,
      targetResolutionDate: existingAction.targetResolutionDate,
      escalatedTo: existingAction.escalatedTo || ''
    };
  }

  const defaultImpact = comp
    ? `Deficit of ${Math.abs(comp.stockDeficit).toLocaleString()} ${comp.uom} limits production to ${comp.projectedCoverageFgUnits.toLocaleString()} FGs (Target: ${fg.totalWeekGrossTarget.toLocaleString()})`
    : `Week ${weekNo} gross target is ${fg.totalWeekGrossTarget.toLocaleString()} units (including prior backlog of ${fg.priorBacklog.toLocaleString()}).`;

  return {
    fgCode: fg.fgCode,
    componentCode: comp ? comp.componentCode : '',
    issueType: comp ? 'RM_SHORTAGE' : 'BACKLOG_RECOVERY',
    description: comp
      ? `Shortage of component ${comp.componentCode} (${comp.componentDescription}) from vendor ${comp.vendorName}.`
      : `Review production plan and component alignment for ${fg.fgDescription}.`,
    impactSummary: defaultImpact,
    status: 'AMICABLE_SOLUTION_AGREED',
    resolutionNotes: '',
    agreedAction: comp
      ? `Supplier ${comp.vendorName} to expedite batch via express transit before Wednesday morning shift.`
      : 'Production line to sequence high-stock variants first while inward arrives.',
    assignedOwner: comp ? `${comp.buyerName} (Buyer)` : 'Vikram Mehta (Supply Planner)',
    targetResolutionDate: `${selectedMonth}-12`,
    escalatedTo: ''
  };
};

export const buildUpdatedActionsList = (
  actionFormData: ActionFormData,
  cockpitItems: FGWeekProductionCockpitItem[],
  mondayReviewActions: MondayReviewActionItem[],
  selectedMonth: string,
  selectedWeekId: string
): MondayReviewActionItem[] => {
  const nowIso = new Date().toISOString();
  const targetFG = cockpitItems.find((item) => item.fgCode === actionFormData.fgCode);

  const newActionItem: MondayReviewActionItem = {
    id: `act-${Date.now()}`,
    month: selectedMonth,
    weekId: selectedWeekId,
    fgCode: actionFormData.fgCode,
    fgDescription: targetFG ? targetFG.fgDescription : 'Finished Good',
    componentCode: actionFormData.componentCode || undefined,
    componentDescription: actionFormData.componentCode
      ? targetFG?.explodedBOM.find((b) => b.componentCode === actionFormData.componentCode)?.componentDescription
      : undefined,
    issueType: actionFormData.issueType,
    description: actionFormData.description,
    impactSummary: actionFormData.impactSummary,
    status: actionFormData.status,
    resolutionNotes: actionFormData.resolutionNotes,
    agreedAction: actionFormData.agreedAction,
    assignedOwner: actionFormData.assignedOwner,
    targetResolutionDate: actionFormData.targetResolutionDate,
    escalatedTo: actionFormData.escalatedTo || undefined,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  const filtered = mondayReviewActions.filter(
    (a) =>
      !(
        a.fgCode === actionFormData.fgCode &&
        a.weekId === selectedWeekId &&
        (actionFormData.componentCode ? a.componentCode === actionFormData.componentCode : !a.componentCode)
      )
  );

  return [...filtered, newActionItem];
};

export const buildFreezeUpdate = (
  okFGs: FGWeekProductionCockpitItem[],
  planFreezeList: FGPlanFreezeItem[],
  selectedMonth: string,
  selectedWeekId: string
): FGPlanFreezeItem[] => {
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const okFgCodes = new Set(okFGs.map((f) => f.fgCode));
  const remaining = planFreezeList.filter(
    (f) => !(okFgCodes.has(f.fgCode) && f.month === selectedMonth && f.weekId === selectedWeekId)
  );
  const newFrozen: FGPlanFreezeItem[] = okFGs.map((fg) => ({
    fgCode: fg.fgCode,
    month: selectedMonth,
    weekId: selectedWeekId,
    status: 'FROZEN',
    frozenAt: nowTime,
    frozenBy: 'System Auto-Rule (All Materials OK)',
    freezeNotes: `Auto-frozen by System: Verified 100% component stock and inward delivery coverage for ${fg.totalWeekGrossTarget.toLocaleString()} units. No review discussion needed.`
  }));
  return [...remaining, ...newFrozen];
};

export const buildSingleConfirmFreeze = (
  freezeTargetFG: FreezeTargetFG,
  planFreezeList: FGPlanFreezeItem[],
  selectedMonth: string,
  selectedWeekId: string,
  freezePlannerName: string,
  freezeNotes: string
): FGPlanFreezeItem[] => {
  const isCurrentlyFrozen = freezeTargetFG.currentStatus === 'FROZEN';
  const newStatus: PlanFreezeStatus = isCurrentlyFrozen ? 'DRAFT' : 'FROZEN';
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const updatedFreezeList = planFreezeList.filter(
    (f) => !(f.fgCode === freezeTargetFG.fgCode && f.month === selectedMonth && f.weekId === selectedWeekId)
  );
  if (newStatus === 'FROZEN') {
    updatedFreezeList.push({
      fgCode: freezeTargetFG.fgCode,
      month: selectedMonth,
      weekId: selectedWeekId,
      status: 'FROZEN',
      frozenAt: nowTime,
      frozenBy: freezePlannerName,
      freezeNotes
    });
  }
  return updatedFreezeList;
};

export const buildSingleAutoFreeze = (
  fg: FGWeekProductionCockpitItem,
  planFreezeList: FGPlanFreezeItem[],
  selectedMonth: string,
  selectedWeekId: string
): FGPlanFreezeItem[] => {
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const remaining = planFreezeList.filter(
    (f) => !(f.fgCode === fg.fgCode && f.month === selectedMonth && f.weekId === selectedWeekId)
  );
  const newFreezeItem: FGPlanFreezeItem = {
    fgCode: fg.fgCode,
    month: selectedMonth,
    weekId: selectedWeekId,
    status: 'FROZEN',
    frozenAt: nowTime,
    frozenBy: 'System Auto-Rule (All Materials OK)',
    freezeNotes: `Auto-frozen by System: Verified 100% component availability for ${fg.totalWeekGrossTarget.toLocaleString()} units. No discussion needed.`
  };
  return [...remaining, newFreezeItem];
};

export const buildManagerApproveFreeze = (
  cockpitItems: FGWeekProductionCockpitItem[],
  planFreezeList: FGPlanFreezeItem[],
  selectedMonth: string,
  selectedWeekId: string,
  roleLabel: string
): FGPlanFreezeItem[] | null => {
  const draftItems = cockpitItems.filter((i) => i.freezeStatus === 'DRAFT');
  if (draftItems.length === 0) return null;
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const newFreezes: FGPlanFreezeItem[] = draftItems.map((fg) => ({
    fgCode: fg.fgCode,
    month: selectedMonth,
    weekId: selectedWeekId,
    status: 'FROZEN',
    frozenAt: nowTime,
    frozenBy: `${roleLabel} (Approved)`,
    freezeNotes: `Weekly production target of ${fg.totalWeekGrossTarget} units officially approved & frozen by Plant Management.`
  }));
  const draftCodes = new Set(draftItems.map((d) => d.fgCode));
  const keptFreezes = planFreezeList.filter(
    (f) => !(f.month === selectedMonth && f.weekId === selectedWeekId && draftCodes.has(f.fgCode))
  );
  return [...keptFreezes, ...newFreezes];
};
