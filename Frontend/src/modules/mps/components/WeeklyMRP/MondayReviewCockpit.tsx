import React from 'react';
import { Table, TableEmpty, Th } from '../../../../ui';
import { HistoryDrawer } from './HistoryDrawer';
import { SupplyRiskHeatmap } from './SupplyRiskHeatmap';
import { MondayReviewCockpitProps } from './mondayReviewModels';
import { useMondayReviewCockpit } from './useMondayReviewCockpit';
import { MondayReviewHeaderBar } from './MondayReviewHeaderBar';
import { MondayReviewFGRow } from './MondayReviewFGRow';
import { MondayReviewBomSubtable } from './MondayReviewBomSubtable';
import { MondayReviewActionAndFreezeModals } from './MondayReviewActionAndFreezeModals';
import { MondayReviewDeliveryModal } from './MondayReviewDeliveryModal';
import { MondayReviewCommonPartsModal } from './MondayReviewCommonPartsModal';
import { MondayReviewCapacityModal } from './MondayReviewCapacityModal';

export const MondayReviewCockpit: React.FC<MondayReviewCockpitProps> = (props) => {
  const {
    monthlyPlans,
    weeks,
    boms,
    vendorBuyers,
    mb51List,
    stockList,
    vendorDeliverySchedules,
    planFreezeList,
    deliveryScheduleChangeLogs,
    selectedMonth,
    onSelectMonth,
    currentRole = 'supply_planner',
    onSelectRole,
    isSidebarCollapsed = true,
    onToggleSidebar,
    openingStockDate,
    onToday,
    capacityResult,
    overThreeShiftsCount = 0,
    canManageLineCapacity = false,
    onToggleSunday,
    togglingLine = null,
    onNavigateToCapacityHeatmap
  } = props;

  const state = useMondayReviewCockpit(props);

  return (
    <div className="space-y-4 w-full">
      {/* 1. Header Control Bar (SPACIOUS & CLEAN LAYOUT) */}
      <MondayReviewHeaderBar
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={onToggleSidebar}
        selectedMonth={selectedMonth}
        onSelectMonth={onSelectMonth}
        onToday={onToday}
        monthWeeks={state.cockpit.monthWeeks}
        selectedWeek={state.cockpit.selectedWeek}
        setSelectedWeekId={state.setSelectedWeekId}
        horizonFilter={state.horizonFilter}
        setHorizonFilter={state.setHorizonFilter}
        nextWeekCriticalFGsCount={state.cockpit.nextWeekCriticalFGsCount}
        selectedMiniFactory={state.selectedMiniFactory}
        setSelectedMiniFactory={state.setSelectedMiniFactory}
        miniFactories={state.miniFactories}
        criticalityFilter={state.criticalityFilter}
        setCriticalityFilter={state.setCriticalityFilter}
        cockpitTotalCount={state.cockpit.cockpitItems.length}
        criticalFGsCount={state.cockpit.criticalFGsCount}
        inadequateDeliveryCount={state.cockpit.inadequateDeliveryCount}
        frozenFGsCount={state.cockpit.frozenFGsCount}
        activeEscalationsCount={state.cockpit.activeEscalationsCount}
        currentRole={currentRole}
        currentRoleLabel={state.currentRoleDef.label}
        onSelectRole={onSelectRole}
        isNotificationExpanded={state.isNotificationExpanded}
        setIsNotificationExpanded={state.setIsNotificationExpanded}
        roleTasks={state.roleTasks}
        searchTerm={state.searchTerm}
        setSearchTerm={state.setSearchTerm}
        hideOkMaterials={state.hideOkMaterials}
        setHideOkMaterials={state.setHideOkMaterials}
        okFGsCount={state.okFGs.length}
        handleAutoFreezeAllOkPlans={state.handleAutoFreezeAllOkPlans}
        isHeatmapExpanded={state.isHeatmapExpanded}
        setIsHeatmapExpanded={state.setIsHeatmapExpanded}
        vendorDeliverySchedules={vendorDeliverySchedules}
        setIsCapacityModalOpen={state.setIsCapacityModalOpen}
        capacityAlertCount={state.capacityAlertCount}
        overThreeShiftsCount={overThreeShiftsCount}
        materialDelayedLinesCount={state.materialDelayedLinesCount}
        filteredCapacityLinesCount={state.filteredCapacityLines.length}
        setIsCommonPartsModalOpen={state.setIsCommonPartsModalOpen}
        commonPartsCount={state.commonPartsList.length}
        handleOpenHistoryDrawer={state.handleOpenHistoryDrawer}
        deliveryScheduleChangeLogsCount={deliveryScheduleChangeLogs.length}
        handleExportCSV={state.handleExportCSV}
        handleExpandAll={state.handleExpandAll}
        filteredCockpitItemsCount={state.filteredCockpitItems.length}
      />

      {/* 2. Color-Coded Supply Risk Heatmap (Overdue Delivery Schedules Tracker) */}
      {state.isHeatmapExpanded && (
        <SupplyRiskHeatmap
          vendorDeliverySchedules={vendorDeliverySchedules}
          vendorBuyers={vendorBuyers}
          boms={boms}
          monthlyPlans={monthlyPlans}
          weeks={weeks}
          selectedMonth={selectedMonth}
          selectedWeekId={state.selectedWeekId}
          stockList={stockList}
          mb51List={mb51List}
          planFreezeList={planFreezeList}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          activeVendorFilter={state.vendorHeatmapFilter}
          onSelectVendorFilter={(vendorNameOrCode) => state.setVendorHeatmapFilter(vendorNameOrCode)}
          onOpenHistoryDrawer={state.handleOpenHistoryDrawer}
          onOpenDeliveryModal={state.handleOpenDeliveryModalFromHeatmap}
          onOpenActionModal={state.handleOpenActionModalFromHeatmap}
        />
      )}

      {/* 3. Main Tabular Cockpit */}
      <Table>
        <thead>
          <tr>
            <Th className="w-10 text-center">BOM</Th>
            <Th className="min-w-[140px]">FG part no.</Th>
            <Th className="min-w-[200px]">FG description</Th>
            <Th className="min-w-[160px] w-44">Monthly plan completion</Th>
            <Th numeric className="w-24">Prior plan</Th>
            <Th numeric className="w-28">Prior actual (101)</Th>
            <Th numeric className="w-28">Prior backlog</Th>
            <Th numeric className="w-24">W{state.cockpit.selectedWeek.weekNo} plan</Th>
            <Th numeric className="w-28 bg-sunken font-semibold text-ink">
              Gross target
            </Th>
            <Th
              numeric
              className="w-28 bg-brand-tint text-brand-ink border-x border-line"
              title="Current actual run rate based on Mvt 101 production receipts / elapsed working days"
            >
              Current rate
            </Th>
            <Th
              numeric
              className="w-28 bg-warn-tint text-warn-ink border-r border-line"
              title="Asking rate required to fulfill gross target across operational working days"
            >
              Asking rate
            </Th>
            <Th numeric className="w-24">Net gap</Th>
            <Th className="text-center w-20">W3 plan</Th>
            <Th className="text-center w-20">W4 plan</Th>
            <Th className="text-center w-28">Health</Th>
            <Th className="text-center w-24">Freeze</Th>
            <Th className="text-right w-40">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {state.filteredCockpitItems.length === 0 ? (
            <TableEmpty colSpan={17}>
              No finished goods matched the selected filters.
            </TableEmpty>
          ) : (
            state.filteredCockpitItems.map((fg) => {
              const isExpanded = !!state.expandedFGMap[fg.fgCode];
              return (
                <React.Fragment key={fg.fgCode}>
                  <MondayReviewFGRow
                    fg={fg}
                    isExpanded={isExpanded}
                    selectedWeek={state.cockpit.selectedWeek}
                    monthWeeks={state.cockpit.monthWeeks}
                    capacityFgByCode={state.capacityFgByCode}
                    lineCapacityByName={state.lineCapacityByName}
                    onToggleFGExpand={state.toggleFGExpand}
                    onOpenCapacityModal={() => state.setIsCapacityModalOpen(true)}
                    onAutoFreezeSingleFG={state.handleAutoFreezeSingleFG}
                    onOpenDiscussModal={state.handleOpenDiscussModal}
                    onOpenFreezeModal={state.handleOpenFreezeModal}
                  />

                  {isExpanded && (
                    <MondayReviewBomSubtable
                      fg={fg}
                      selectedWeek={state.cockpit.selectedWeek}
                      hideOkMaterials={state.hideOkMaterials}
                      setHideOkMaterials={state.setHideOkMaterials}
                      isSupplyPlanner={state.isSupplyPlanner}
                      fgViewModeMap={state.fgViewModeMap}
                      setFgViewModeMap={state.setFgViewModeMap}
                      expandedCompIds={state.expandedCompIds}
                      compExpandedTab={state.compExpandedTab}
                      toggleCompExpand={state.toggleCompExpand}
                      toggleAllCompExpandForFG={state.toggleAllCompExpandForFG}
                      setComponentSubTab={state.setComponentSubTab}
                      setIsCommonPartsModalOpen={state.setIsCommonPartsModalOpen}
                      vendorDeliverySchedules={vendorDeliverySchedules}
                      stockList={stockList}
                      openingStockDate={openingStockDate}
                      deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
                      handleUpdateSingleDeliverySchedule={state.handleUpdateSingleDeliverySchedule}
                      handleOpenDeliveryModal={state.handleOpenDeliveryModal}
                      handleDeleteSchedule={state.handleDeleteSchedule}
                      handleOpenHistoryDrawer={state.handleOpenHistoryDrawer}
                      handleOpenDiscussModal={state.handleOpenDiscussModal}
                      toggleFGExpand={state.toggleFGExpand}
                    />
                  )}
                </React.Fragment>
              );
            })
          )}
        </tbody>
      </Table>

      {/* Modals & Drawers */}
      <MondayReviewActionAndFreezeModals
        isActionModalOpen={state.isActionModalOpen}
        setIsActionModalOpen={state.setIsActionModalOpen}
        actionFormData={state.actionFormData}
        setActionFormData={state.setActionFormData}
        handleSaveAction={state.handleSaveAction}
        isFreezeModalOpen={state.isFreezeModalOpen}
        setIsFreezeModalOpen={state.setIsFreezeModalOpen}
        freezeTargetFG={state.freezeTargetFG}
        freezePlannerName={state.freezePlannerName}
        setFreezePlannerName={state.setFreezePlannerName}
        freezeNotes={state.freezeNotes}
        setFreezeNotes={state.setFreezeNotes}
        handleConfirmFreeze={state.handleConfirmFreeze}
      />

      <MondayReviewDeliveryModal
        isDeliveryModalOpen={state.isDeliveryModalOpen}
        setIsDeliveryModalOpen={state.setIsDeliveryModalOpen}
        editingScheduleId={state.editingScheduleId}
        deliveryFormData={state.deliveryFormData}
        setDeliveryFormData={state.setDeliveryFormData}
        vendorDeliverySchedules={vendorDeliverySchedules}
        stockList={stockList}
        handleOpenHistoryDrawer={state.handleOpenHistoryDrawer}
        handleSaveDeliverySchedule={state.handleSaveDeliverySchedule}
        handleCancelDeliveryScheduleInModal={state.handleCancelDeliveryScheduleInModal}
      />

      <HistoryDrawer
        isOpen={state.isHistoryDrawerOpen}
        onClose={() => {
          state.setIsHistoryDrawerOpen(false);
          state.setHistoryDrawerFilter(null);
        }}
        filter={state.historyDrawerFilter}
        onClearFilter={() => state.setHistoryDrawerFilter(null)}
        deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
        planFreezeList={planFreezeList}
      />

      <MondayReviewCommonPartsModal
        isOpen={state.isCommonPartsModalOpen}
        onClose={() => state.setIsCommonPartsModalOpen(false)}
        commonPartsList={state.commonPartsList}
      />

      <MondayReviewCapacityModal
        isOpen={state.isCapacityModalOpen}
        onClose={() => state.setIsCapacityModalOpen(false)}
        selectedWeek={state.cockpit.selectedWeek}
        selectedMonth={selectedMonth}
        selectedMiniFactory={state.selectedMiniFactory}
        capacityResult={capacityResult}
        filteredCapacityLines={state.filteredCapacityLines}
        overThreeShiftsCount={overThreeShiftsCount}
        materialDelayedLinesCount={state.materialDelayedLinesCount}
        canManageLineCapacity={canManageLineCapacity}
        togglingLine={togglingLine}
        onToggleSunday={onToggleSunday}
        onNavigateToCapacityHeatmap={onNavigateToCapacityHeatmap}
        capacityModalExpandedLine={state.capacityModalExpandedLine}
        setCapacityModalExpandedLine={state.setCapacityModalExpandedLine}
      />
    </div>
  );
};
