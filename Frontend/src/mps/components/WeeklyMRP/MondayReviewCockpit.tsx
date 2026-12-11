import React from 'react';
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
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider">
                <th className="py-3.5 px-3.5 w-10 text-center">BOM</th>
                <th className="py-3.5 px-3.5 min-w-[140px]">FG Part No.</th>
                <th className="py-3.5 px-3.5 min-w-[200px]">FG Description</th>
                <th className="py-3.5 px-3.5 min-w-[160px] w-44">Monthly Plan Completion</th>
                <th className="py-3.5 px-2.5 text-right w-24">Prior Plan</th>
                <th className="py-3.5 px-2.5 text-right w-28">Prior Actual (101)</th>
                <th className="py-3.5 px-2.5 text-right w-28">Prior Backlog</th>
                <th className="py-3.5 px-2.5 text-right w-24">W{state.cockpit.selectedWeek.weekNo} Plan</th>
                <th className="py-3.5 px-2.5 text-right w-28 bg-slate-200/70 font-bold text-slate-900">
                  Gross Target
                </th>
                <th
                  className="py-3.5 px-2.5 text-right w-28 bg-blue-50/80 font-bold text-blue-950 border-x border-slate-200/60"
                  title="Current Actual Run Rate based on Mvt 101 production receipts / elapsed working days"
                >
                  Current Rate
                </th>
                <th
                  className="py-3.5 px-2.5 text-right w-28 bg-amber-50/80 font-bold text-amber-950 border-r border-slate-200/60"
                  title="Asking Rate required to fulfill Gross Target across operational working days"
                >
                  Asking Rate
                </th>
                <th className="py-3.5 px-2.5 text-right w-24">Net Gap</th>
                <th className="py-3.5 px-2.5 text-center w-20">W3 Plan</th>
                <th className="py-3.5 px-2.5 text-center w-20">W4 Plan</th>
                <th className="py-3.5 px-2.5 text-center w-28">Health</th>
                <th className="py-3.5 px-2.5 text-center w-24">Freeze</th>
                <th className="py-3.5 px-3.5 text-right w-40">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.filteredCockpitItems.length === 0 ? (
                <tr>
                  <td colSpan={17} className="py-8 text-center text-slate-400">
                    No Finished Goods matched the selected filters.
                  </td>
                </tr>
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
          </table>
        </div>
      </div>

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
