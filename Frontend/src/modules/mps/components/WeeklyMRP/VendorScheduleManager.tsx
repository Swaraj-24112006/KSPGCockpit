import React from 'react';
import {
  BOMItem,
  VendorBuyerItem,
  WeekDefinition,
  MonthlyPlanItem,
  MB51TransactionItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog,
  UserRole,
  FGPlanFreezeItem
} from '../../types';
import { HistoryDrawer } from './HistoryDrawer';
import { SupplyRiskHeatmap } from './SupplyRiskHeatmap';
import { useVendorScheduleManager } from './useVendorScheduleManager';
import { VendorScheduleHeaderAndKpis } from './VendorScheduleHeaderAndKpis';
import { VendorScheduleConsolidatedTable } from './VendorScheduleConsolidatedTable';
import { VendorScheduleListTable } from './VendorScheduleListTable';
import { VendorScheduleUploadModal } from './VendorScheduleUploadModal';
import { VendorScheduleFormAndCommonModals } from './VendorScheduleFormAndCommonModals';

interface VendorScheduleManagerProps {
  monthlyPlans: MonthlyPlanItem[];
  weeks: WeekDefinition[];
  boms: BOMItem[];
  vendorBuyers: VendorBuyerItem[];
  mb51List: MB51TransactionItem[];
  stockList: StockReportItem[];
  vendorDeliverySchedules: VendorDeliverySchedule[];
  onUpdateVendorDeliverySchedules: (schedules: VendorDeliverySchedule[]) => void;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  onUpdateDeliveryScheduleChangeLogs: (logs: VendorDeliveryScheduleChangeLog[]) => void;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  openingStockDate?: string;
  planFreezeList?: FGPlanFreezeItem[];
  globalSearchTerm?: string;
  selectedWeekId?: string;
  onSelectWeek?: (weekId: string) => void;
  onToday?: () => void;
  canManage?: boolean;
}

export const VendorScheduleManager: React.FC<VendorScheduleManagerProps> = ({
  monthlyPlans,
  weeks,
  boms,
  vendorBuyers,
  mb51List,
  stockList,
  vendorDeliverySchedules,
  onUpdateVendorDeliverySchedules,
  deliveryScheduleChangeLogs,
  onUpdateDeliveryScheduleChangeLogs,
  selectedMonth,
  onSelectMonth,
  currentRole,
  openingStockDate,
  planFreezeList,
  globalSearchTerm = '',
  selectedWeekId: selectedWeekIdProp,
  onSelectWeek: onSelectWeekProp,
  onToday,
  canManage
}) => {
  const effectiveCanManage = canManage !== undefined ? canManage : (currentRole === 'supply_planner');
  const s = useVendorScheduleManager({
    monthlyPlans,
    weeks,
    boms,
    vendorBuyers,
    stockList,
    vendorDeliverySchedules,
    onUpdateVendorDeliverySchedules,
    deliveryScheduleChangeLogs,
    onUpdateDeliveryScheduleChangeLogs,
    selectedMonth,
    currentRole,
    openingStockDate,
    planFreezeList,
    globalSearchTerm,
    selectedWeekIdProp,
    onSelectWeekProp
  });

  return (
    <div className="space-y-4">
      <VendorScheduleHeaderAndKpis
        notification={s.notification}
        onDismissNotification={() => s.setNotification(null)}
        effectiveCanManage={effectiveCanManage}
        handleDownloadPrefilledTemplate={s.handleDownloadPrefilledTemplate}
        handleDownloadBlankTemplate={s.handleDownloadBlankTemplate}
        handleExportConsolidatedReport={s.handleExportConsolidatedReport}
        onOpenHistoryDrawer={() => s.handleOpenHistoryDrawer({ title: 'Vendor Delivery Schedule & PO Change History' })}
        deliveryScheduleChangeLogsCount={deliveryScheduleChangeLogs.length}
        onOpenUploadModal={() => s.setIsUploadModalOpen(true)}
        onOpenAddSingleModal={() => s.handleOpenAddSingleModal()}
        handleAutoFillAllDeficits={s.handleAutoFillAllDeficits}
        summaryMetrics={s.summaryMetrics}
        scopeMode={s.scopeMode}
        setScopeMode={s.setScopeMode}
        activeWeek={s.activeWeek}
        activeWeekId={s.activeWeekId}
        setActiveWeekId={s.setActiveWeekId}
        monthWeeks={s.monthWeeks}
        selectedMonth={selectedMonth}
        onSelectMonth={onSelectMonth}
        onToday={onToday}
        vendorDeliverySchedules={vendorDeliverySchedules}
        activeTab={s.activeTab}
        setActiveTab={s.setActiveTab}
        filteredRowsCount={s.filteredRows.length}
        consolidatedRows={s.consolidatedRows}
        searchTerm={s.searchTerm}
        setSearchTerm={s.setSearchTerm}
        selectedBuyer={s.selectedBuyer}
        setSelectedBuyer={s.setSelectedBuyer}
        buyerOptions={s.buyerOptions}
        selectedCategory={s.selectedCategory}
        setSelectedCategory={s.setSelectedCategory}
        criticalityFilter={s.criticalityFilter}
        setCriticalityFilter={s.setCriticalityFilter}
      />

      {s.activeTab === 'supply_risk_heatmap' && (
        <SupplyRiskHeatmap
          vendorDeliverySchedules={vendorDeliverySchedules}
          vendorBuyers={vendorBuyers}
          boms={boms}
          monthlyPlans={monthlyPlans}
          weeks={weeks}
          selectedMonth={selectedMonth}
          selectedWeekId={s.activeWeekId}
          stockList={stockList}
          mb51List={mb51List}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          onOpenHistoryDrawer={(filter) => s.handleOpenHistoryDrawer(filter)}
          onOpenDeliveryModal={(componentCode, schedule) => {
            const compRow = s.consolidatedRows.find((r) => r.componentCode === componentCode);
            s.handleOpenAddSingleModal(compRow, schedule);
          }}
        />
      )}

      {s.activeTab === 'consolidated_matrix' && (
        <VendorScheduleConsolidatedTable
          filteredRows={s.filteredRows}
          scopeMode={s.scopeMode}
          activeWeek={s.activeWeek}
          monthWeeks={s.monthWeeks}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          effectiveCanManage={effectiveCanManage}
          onSelectCommonComp={(row) => {
            s.setSelectedCommonComp(row);
            s.setIsCommonPartsModalOpen(true);
          }}
          onOpenAddSingleModal={s.handleOpenAddSingleModal}
          onOpenHistoryDrawer={s.handleOpenHistoryDrawer}
        />
      )}

      {s.activeTab === 'schedules_list' && (
        <VendorScheduleListTable
          vendorDeliverySchedules={vendorDeliverySchedules}
          consolidatedRows={s.consolidatedRows}
          boms={boms}
          stockList={stockList}
          openingStockDate={openingStockDate}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          effectiveCanManage={effectiveCanManage}
          getUploadDate={s.getUploadDate}
          onOpenAddSingleModal={s.handleOpenAddSingleModal}
          onDeleteSchedule={s.handleDeleteSchedule}
          onOpenHistoryDrawer={s.handleOpenHistoryDrawer}
        />
      )}

      <VendorScheduleUploadModal
        isOpen={s.isUploadModalOpen}
        onClose={() => {
          s.setIsUploadModalOpen(false);
          s.setParsedRows([]);
          s.setPastedText('');
        }}
        uploadFileName={s.uploadFileName}
        pastedText={s.pastedText}
        setPastedText={s.setPastedText}
        uploadScope={s.uploadScope}
        setUploadScope={s.setUploadScope}
        importMode={s.importMode}
        setImportMode={s.setImportMode}
        uploadPlannerName={s.uploadPlannerName}
        setUploadPlannerName={s.setUploadPlannerName}
        parsedRows={s.parsedRows}
        activeWeek={s.activeWeek}
        selectedMonth={selectedMonth}
        handleFileUpload={s.handleFileUpload}
        handleParsePastedText={s.handleParsePastedText}
        handleDownloadPrefilledTemplate={s.handleDownloadPrefilledTemplate}
        handleDownloadBlankTemplate={s.handleDownloadBlankTemplate}
        handleApplyUploadSchedules={s.handleApplyUploadSchedules}
      />

      <VendorScheduleFormAndCommonModals
        isSingleScheduleModalOpen={s.isSingleScheduleModalOpen}
        onCloseSingleModal={() => s.setIsSingleScheduleModalOpen(false)}
        singleScheduleForm={s.singleScheduleForm}
        setSingleScheduleForm={s.setSingleScheduleForm}
        consolidatedRows={s.consolidatedRows}
        getUploadDate={s.getUploadDate}
        handleSaveSingleSchedule={s.handleSaveSingleSchedule}
        isCommonPartsModalOpen={s.isCommonPartsModalOpen}
        onCloseCommonPartsModal={() => s.setIsCommonPartsModalOpen(false)}
        selectedCommonComp={s.selectedCommonComp}
        monthlyPlans={monthlyPlans}
        selectedMonth={selectedMonth}
      />

      <HistoryDrawer
        isOpen={s.isHistoryDrawerOpen}
        onClose={() => {
          s.setIsHistoryDrawerOpen(false);
          s.setHistoryDrawerFilter(null);
        }}
        filter={s.historyDrawerFilter}
        onClearFilter={() => s.setHistoryDrawerFilter(null)}
        deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
      />
    </div>
  );
};
