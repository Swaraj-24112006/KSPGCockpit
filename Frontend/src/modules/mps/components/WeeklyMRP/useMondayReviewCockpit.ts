import React, { useState } from 'react';
import {
  ExplodedBOMComponentSummary,
  FGWeekProductionCockpitItem,
  USER_ROLES,
  VendorDeliverySchedule
} from '../../types';
import { computeMondayReviewCockpit } from '../../utils/mondayReviewEngine';
import { todayISO } from '../../utils/dateContext';
import { HistoryDrawerFilter } from './HistoryDrawer';
import {
  ActionFormData,
  ComponentSubTabType,
  CriticalityFilterType,
  DeliveryFormData,
  FreezeTargetFG,
  HorizonFilterType,
  MondayReviewCockpitProps,
  createInitialActionFormData,
  createInitialDeliveryFormData
} from './mondayReviewModels';
import {
  computeRoleTasksList,
  exportCockpitCSV,
  extractCommonParts
} from './mondayReviewCalc';
import {
  applyCancelDeliverySchedule,
  applyDeleteDeliverySchedule,
  applySaveDeliverySchedule,
  buildDeliveryFormFromComponent,
  buildDeliveryFormFromHeatmap,
  buildSingleDeliveryUpdate
} from './mondayReviewDeliveryHandlers';
import {
  buildCapacityLookups,
  buildDiscussFormData,
  buildFreezeUpdate,
  buildManagerApproveFreeze,
  buildSingleAutoFreeze,
  buildSingleConfirmFreeze,
  buildUpdatedActionsList,
  discoverMiniFactories,
  filterCockpitItems
} from './mondayReviewActions';
import { matchesMiniFactoryFilter } from '../../utils/lineCapacityEngine';

export const useMondayReviewCockpit = ({
  monthlyPlans,
  weeks,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  vendorDeliverySchedules,
  onUpdateVendorDeliverySchedules,
  mondayReviewActions,
  onUpdateMondayReviewActions,
  planFreezeList,
  onUpdatePlanFreezeList,
  deliveryScheduleChangeLogs,
  onUpdateDeliveryScheduleChangeLogs,
  selectedMonth,
  currentRole = 'supply_planner',
  openingStockDate,
  selectedWeekId: selectedWeekIdProp,
  onSelectWeek,
  capacityResult
}: MondayReviewCockpitProps) => {
  const isSupplyPlanner = currentRole === 'supply_planner';
  const currentRoleDef = USER_ROLES.find((r) => r.id === currentRole) || USER_ROLES[1];

  const [localWeekId, setLocalWeekId] = useState<string>('w-default');
  const selectedWeekId = selectedWeekIdProp || localWeekId;
  const setSelectedWeekId = (id: string) => {
    if (onSelectWeek) onSelectWeek(id);
    else setLocalWeekId(id);
  };
  const [selectedMiniFactory, setSelectedMiniFactory] = useState<string>('ALL');
  const [criticalityFilter, setCriticalityFilter] = useState<CriticalityFilterType>('ALL');
  const [horizonFilter, setHorizonFilter] = useState<HorizonFilterType>('CURRENT_WEEK');
  const [hideOkMaterials, setHideOkMaterials] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [isHeatmapExpanded, setIsHeatmapExpanded] = useState<boolean>(false);
  const [vendorHeatmapFilter, setVendorHeatmapFilter] = useState<string | null>(null);
  const [expandedFGMap, setExpandedFGMap] = useState<Record<string, boolean>>({});
  const [isNotificationExpanded, setIsNotificationExpanded] = useState<boolean>(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState<boolean>(false);
  const [fgViewModeMap, setFgViewModeMap] = useState<Record<string, 'TABLE' | 'GANTT'>>({});

  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionFormData, setActionFormData] = useState<ActionFormData>(() =>
    createInitialActionFormData(todayISO())
  );

  const [isDeliveryModalOpen, setIsDeliveryModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [deliveryFormData, setDeliveryFormData] = useState<DeliveryFormData>(() =>
    createInitialDeliveryFormData(todayISO(), selectedWeekId)
  );

  const [isFreezeModalOpen, setIsFreezeModalOpen] = useState(false);
  const [freezeTargetFG, setFreezeTargetFG] = useState<FreezeTargetFG | null>(null);
  const [freezePlannerName, setFreezePlannerName] = useState('Vikram Mehta (Supply Planner)');
  const [freezeNotes, setFreezeNotes] = useState('Plan frozen for Week 2 production. BOM stock reserved.');

  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historyDrawerFilter, setHistoryDrawerFilter] = useState<HistoryDrawerFilter | null>(null);
  const handleOpenHistoryDrawer = (filter?: HistoryDrawerFilter) => {
    setHistoryDrawerFilter(filter || null);
    setIsHistoryDrawerOpen(true);
  };

  const [isCommonPartsModalOpen, setIsCommonPartsModalOpen] = useState(false);
  const [isCapacityModalOpen, setIsCapacityModalOpen] = useState(false);
  const [capacityModalExpandedLine, setCapacityModalExpandedLine] = useState<Record<string, boolean>>({});
  const [expandedCompIds, setExpandedCompIds] = useState<Record<string, boolean>>({});
  const [compExpandedTab, setCompExpandedTab] = useState<Record<string, ComponentSubTabType>>({});

  const toggleCompExpand = (compId: string) => {
    setExpandedCompIds((prev) => ({ ...prev, [compId]: !prev[compId] }));
  };
  const toggleAllCompExpandForFG = (compIds: string[], expand: boolean) => {
    setExpandedCompIds((prev) => {
      const next = { ...prev };
      compIds.forEach((id) => {
        next[id] = expand;
      });
      return next;
    });
  };
  const setComponentSubTab = (compId: string, tab: ComponentSubTabType) => {
    setCompExpandedTab((prev) => ({ ...prev, [compId]: tab }));
  };

  const handleUpdateSingleDeliverySchedule = (updatedSchedule: VendorDeliverySchedule) => {
    const res = buildSingleDeliveryUpdate(
      updatedSchedule,
      vendorDeliverySchedules,
      deliveryScheduleChangeLogs,
      currentRoleDef.label
    );
    onUpdateVendorDeliverySchedules(res.updatedList);
    onUpdateDeliveryScheduleChangeLogs(res.updatedLogs);
  };

  const cockpit = computeMondayReviewCockpit(
    selectedMonth,
    selectedWeekId,
    monthlyPlans,
    weeks,
    boms,
    vendorBuyers,
    mb51List,
    stockList,
    vendorDeliverySchedules,
    mondayReviewActions,
    planFreezeList,
    openingStockDate
  );

  const okFGs = cockpit.cockpitItems.filter(
    (fg) =>
      fg.freezeStatus !== 'FROZEN' &&
      fg.criticalComponentsCount === 0 &&
      fg.maxBuildableFGWithDeliveries >= fg.totalWeekGrossTarget
  );

  const handleAutoFreezeAllOkPlans = () => {
    if (okFGs.length === 0) {
      alert('No unfreezed OK Finished Goods found. All remaining lines either have component deficits or are already frozen.');
      return;
    }
    onUpdatePlanFreezeList(buildFreezeUpdate(okFGs, planFreezeList, selectedMonth, selectedWeekId));
  };

  const handleAutoFreezeSingleFG = (fg: FGWeekProductionCockpitItem) => {
    onUpdatePlanFreezeList(buildSingleAutoFreeze(fg, planFreezeList, selectedMonth, selectedWeekId));
  };

  const miniFactories = discoverMiniFactories(cockpit.cockpitItems, capacityResult?.lines || []);
  const activeMiniFactory =
    selectedMiniFactory === 'ALL' ||
    miniFactories.some((mf) => mf !== 'ALL' && matchesMiniFactoryFilter(mf, selectedMiniFactory))
      ? selectedMiniFactory
      : 'ALL';
  const {
    filteredCapacityLines,
    lineCapacityByName,
    capacityFgByCode,
    materialDelayedLinesCount,
    capacityAlertCount
  } = buildCapacityLookups(capacityResult?.lines || [], activeMiniFactory);

  const toggleFGExpand = (fgCode: string) => {
    setExpandedFGMap((prev) => ({ ...prev, [fgCode]: !prev[fgCode] }));
  };
  const handleExpandAll = (expand: boolean) => {
    const newMap: Record<string, boolean> = {};
    cockpit.cockpitItems.forEach((item) => {
      newMap[item.fgCode] = expand;
    });
    setExpandedFGMap(newMap);
  };

  const filteredCockpitItems = filterCockpitItems(cockpit.cockpitItems, {
    selectedMiniFactory: activeMiniFactory,
    horizonFilter,
    criticalityFilter,
    vendorHeatmapFilter,
    searchTerm
  });

  const handleOpenDiscussModal = (fg: FGWeekProductionCockpitItem, comp?: ExplodedBOMComponentSummary) => {
    setActionFormData(
      buildDiscussFormData(fg, comp, selectedMonth, cockpit.selectedWeek.weekNo, mondayReviewActions)
    );
    setIsActionModalOpen(true);
  };

  const handleSaveAction = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateMondayReviewActions(
      buildUpdatedActionsList(
        actionFormData,
        cockpit.cockpitItems,
        mondayReviewActions,
        selectedMonth,
        selectedWeekId
      )
    );
    setIsActionModalOpen(false);
  };

  const handleOpenFreezeModal = (fg: FGWeekProductionCockpitItem) => {
    setFreezeTargetFG({
      fgCode: fg.fgCode,
      fgDescription: fg.fgDescription,
      grossTarget: fg.totalWeekGrossTarget,
      currentStatus: fg.freezeStatus
    });
    setFreezePlannerName('Vikram Mehta (Supply Planner)');
    setFreezeNotes(
      fg.freezeStatus === 'FROZEN'
        ? 'Unfreezing plan to allow rescheduling.'
        : `Week ${cockpit.selectedWeek.weekNo} plan frozen with stock reserved for ${fg.totalWeekGrossTarget} units.`
    );
    setIsFreezeModalOpen(true);
  };

  const handleConfirmFreeze = () => {
    if (!freezeTargetFG) return;
    onUpdatePlanFreezeList(
      buildSingleConfirmFreeze(
        freezeTargetFG,
        planFreezeList,
        selectedMonth,
        selectedWeekId,
        freezePlannerName,
        freezeNotes
      )
    );
    setIsFreezeModalOpen(false);
  };

  const handleOpenDeliveryModal = (comp: ExplodedBOMComponentSummary, existingSched?: VendorDeliverySchedule) => {
    const defaultPlannerName = isSupplyPlanner
      ? 'Vikram Mehta (Supply Planner)'
      : currentRole === 'buyer'
      ? `${comp.buyerName || 'Rajesh Kumar'} (Buyer)`
      : `${currentRoleDef.label} (${currentRoleDef.shortLabel})`;
    const res = buildDeliveryFormFromComponent(comp, existingSched, stockList, selectedWeekId, defaultPlannerName);
    if (res.blockedAlert) {
      alert(res.blockedAlert);
      return;
    }
    setEditingScheduleId(res.editingId);
    setDeliveryFormData(res.formData);
    setIsDeliveryModalOpen(true);
  };

  const handleOpenDeliveryModalFromHeatmap = (componentCode: string, schedule?: VendorDeliverySchedule) => {
    const defaultPlannerName = isSupplyPlanner ? 'Vikram Mehta (Supply Planner)' : `${currentRoleDef.label}`;
    const res = buildDeliveryFormFromHeatmap(
      componentCode,
      schedule,
      stockList,
      vendorBuyers,
      selectedWeekId,
      defaultPlannerName
    );
    if (res.blockedAlert) {
      alert(res.blockedAlert);
      return;
    }
    setEditingScheduleId(res.editingId);
    setDeliveryFormData(res.formData);
    setIsDeliveryModalOpen(true);
  };

  const handleOpenActionModalFromHeatmap = (vendorName: string, componentCode?: string) => {
    const matchedFG =
      cockpit.cockpitItems.find((fg) =>
        fg.explodedBOM.some((b) => b.vendorName === vendorName || (componentCode && b.componentCode === componentCode))
      ) || cockpit.cockpitItems[0];
    if (matchedFG) {
      const comp = componentCode ? matchedFG.explodedBOM.find((b) => b.componentCode === componentCode) : undefined;
      handleOpenDiscussModal(matchedFG, comp);
    }
  };

  const handleCancelDeliveryScheduleInModal = () => {
    if (!editingScheduleId) return;
    const res = applyCancelDeliverySchedule(
      editingScheduleId,
      deliveryFormData,
      vendorDeliverySchedules,
      deliveryScheduleChangeLogs
    );
    if (res) {
      onUpdateDeliveryScheduleChangeLogs(res.updatedLogs);
      onUpdateVendorDeliverySchedules(res.updatedSchedules);
      setIsDeliveryModalOpen(false);
    }
  };

  const handleSaveDeliverySchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applySaveDeliverySchedule(
      editingScheduleId,
      deliveryFormData,
      stockList,
      vendorDeliverySchedules,
      deliveryScheduleChangeLogs
    );
    if (res.errorAlert) {
      alert(res.errorAlert);
      return;
    }
    if (res.updatedLogs && res.updatedSchedules) {
      onUpdateDeliveryScheduleChangeLogs(res.updatedLogs);
      onUpdateVendorDeliverySchedules(res.updatedSchedules);
    }
    setIsDeliveryModalOpen(false);
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    const changedByLabel = isSupplyPlanner ? 'Vikram Mehta (Supply Planner)' : `${currentRoleDef.label}`;
    const res = applyDeleteDeliverySchedule(
      scheduleId,
      stockList,
      vendorDeliverySchedules,
      deliveryScheduleChangeLogs,
      changedByLabel
    );
    if (!res) return;
    if ('blockedAlert' in res && res.blockedAlert) {
      alert(res.blockedAlert);
      return;
    }
    if (res.updatedLogs && res.updatedSchedules) {
      onUpdateDeliveryScheduleChangeLogs(res.updatedLogs);
      onUpdateVendorDeliverySchedules(res.updatedSchedules);
    }
  };

  const handleExportCSV = () => exportCockpitCSV(cockpit.cockpitItems, selectedMonth, selectedWeekId);
  const { allCommonPartsMap, commonPartsList } = extractCommonParts(cockpit.cockpitItems);

  const handleManagerApproveAndFreezeAll = () => {
    const nextList = buildManagerApproveFreeze(
      cockpit.cockpitItems,
      planFreezeList,
      selectedMonth,
      selectedWeekId,
      currentRoleDef.label
    );
    if (nextList) onUpdatePlanFreezeList(nextList);
  };

  const roleTasks = computeRoleTasksList({
    currentRole,
    cockpit,
    vendorDeliverySchedules,
    commonPartsCount: allCommonPartsMap.size,
    hideOkMaterials,
    setHideOkMaterials,
    setSearchTerm,
    setCriticalityFilter,
    setIsHeatmapExpanded,
    setIsCommonPartsModalOpen,
    handleManagerApproveAndFreezeAll,
    handleExportCSV
  });

  return {
    isSupplyPlanner,
    currentRoleDef,
    selectedWeekId,
    setSelectedWeekId,
    selectedMiniFactory: activeMiniFactory,
    setSelectedMiniFactory,
    criticalityFilter,
    setCriticalityFilter,
    horizonFilter,
    setHorizonFilter,
    hideOkMaterials,
    setHideOkMaterials,
    searchTerm,
    setSearchTerm,
    isHeatmapExpanded,
    setIsHeatmapExpanded,
    vendorHeatmapFilter,
    setVendorHeatmapFilter,
    expandedFGMap,
    isNotificationExpanded,
    setIsNotificationExpanded,
    isRoleMenuOpen,
    setIsRoleMenuOpen,
    fgViewModeMap,
    setFgViewModeMap,
    isActionModalOpen,
    setIsActionModalOpen,
    actionFormData,
    setActionFormData,
    isDeliveryModalOpen,
    setIsDeliveryModalOpen,
    editingScheduleId,
    deliveryFormData,
    setDeliveryFormData,
    isFreezeModalOpen,
    setIsFreezeModalOpen,
    freezeTargetFG,
    freezePlannerName,
    setFreezePlannerName,
    freezeNotes,
    setFreezeNotes,
    isHistoryDrawerOpen,
    setIsHistoryDrawerOpen,
    historyDrawerFilter,
    setHistoryDrawerFilter,
    handleOpenHistoryDrawer,
    isCommonPartsModalOpen,
    setIsCommonPartsModalOpen,
    isCapacityModalOpen,
    setIsCapacityModalOpen,
    capacityModalExpandedLine,
    setCapacityModalExpandedLine,
    expandedCompIds,
    compExpandedTab,
    toggleCompExpand,
    toggleAllCompExpandForFG,
    setComponentSubTab,
    handleUpdateSingleDeliverySchedule,
    cockpit,
    okFGs,
    handleAutoFreezeAllOkPlans,
    handleAutoFreezeSingleFG,
    miniFactories,
    filteredCapacityLines,
    lineCapacityByName,
    capacityFgByCode,
    materialDelayedLinesCount,
    capacityAlertCount,
    toggleFGExpand,
    handleExpandAll,
    filteredCockpitItems,
    handleOpenDiscussModal,
    handleSaveAction,
    handleOpenFreezeModal,
    handleConfirmFreeze,
    handleOpenDeliveryModal,
    handleOpenDeliveryModalFromHeatmap,
    handleOpenActionModalFromHeatmap,
    handleCancelDeliveryScheduleInModal,
    handleSaveDeliverySchedule,
    handleDeleteSchedule,
    handleExportCSV,
    commonPartsList,
    roleTasks
  };
};
