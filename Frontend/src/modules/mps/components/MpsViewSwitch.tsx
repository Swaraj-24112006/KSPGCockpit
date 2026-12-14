import React from 'react';
import { SubViewTab } from './Sidebar';
import { BOMMasterManager } from './MasterData/BOMMasterManager';
import { FGHeaderManager } from './MasterData/FGHeaderManager';
import { ComponentManager } from './MasterData/ComponentManager';
import { CommonComponentsDashboard } from './MasterData/CommonComponentsDashboard';
import { VendorBuyerManager } from './MasterData/VendorBuyerManager';
import { LineCapacityMasterManager } from './MasterData/LineCapacityMasterManager';
import { WeekDefinitionManager } from './MonthlyUpload/WeekDefinitionManager';
import { MonthlyPlanManager } from './MonthlyUpload/MonthlyPlanManager';
import { MB51ReportManager } from './MondayUpload/MB51ReportManager';
import { StockReportManager } from './MondayUpload/StockReportManager';
import { MondayReviewCockpit } from './WeeklyMRP/MondayReviewCockpit';
import { ManagementProductionLossReport } from './Analytics/ManagementProductionLossReport';
import { SupplyChainCriticalMaterialOnePager } from './Analytics/SupplyChainCriticalMaterialOnePager';
import { PerformanceDashboard } from './Analytics/PerformanceDashboard';
import { VendorScheduleManager } from './WeeklyMRP/VendorScheduleManager';
import { WeeklyFGSupplyView } from './WeeklyMRP/WeeklyFGSupplyView';
import { WeeklyRMSupplyView } from './WeeklyMRP/WeeklyRMSupplyView';
import { OperationalLineCapacityView } from './WeeklyMRP/OperationalLineCapacityView';
import { AuditLogView } from './WeeklyMRP/AuditLogView';
import type { useMpsModuleState } from '../hooks/useMpsModuleState';

type MpsState = ReturnType<typeof useMpsModuleState>;

interface MpsViewSwitchProps {
  state: MpsState;
}

export const MpsViewSwitch: React.FC<MpsViewSwitchProps> = ({ state }) => {
  const {
    activeSubView,
    setActiveSubView,
    currentRole,
    setCurrentRole,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    selectedMonth,
    selectedWeekId,
    setSelectedWeekId,
    globalSearchTerm,
    boms,
    setBoms,
    vendorBuyers,
    setVendorBuyers,
    weeksForUi,
    setWeeks,
    monthlyPlans,
    setMonthlyPlans,
    mb51List,
    setMb51List,
    stockList,
    setStockList,
    openingStockDate,
    setOpeningStockDate,
    vendorDeliverySchedules,
    setVendorDeliverySchedules,
    mondayReviewActions,
    setMondayReviewActions,
    planFreezeList,
    setPlanFreezeList,
    deliveryScheduleChangeLogs,
    setDeliveryScheduleChangeLogs,
    lineCapacity,
    handleSelectMonth,
    goToToday,
    permissions
  } = state;

  return (
    <>
      {activeSubView === 'supply_chain_one_pager' && (
        <SupplyChainCriticalMaterialOnePager
          selectedMonth={selectedMonth}
          setSelectedMonth={handleSelectMonth}
          weeks={weeksForUi}
          monthlyPlans={monthlyPlans}
          boms={lineCapacity.enrichedBoms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          onUpdateVendorDeliverySchedules={setVendorDeliverySchedules}
          planFreezeList={planFreezeList}
          openingStockDate={openingStockDate}
          onNavigateToCockpit={() => setActiveSubView('monday_review_cockpit')}
          onNavigateToVendorSchedule={() => setActiveSubView('update_delivery_schedule')}
          capacityForecast={lineCapacity.capacityForecast}
          onNavigateToCapacityHeatmap={() => setActiveSubView('operational_line_capacity')}
        />
      )}

      {activeSubView === 'monday_review_cockpit' && (
        <MondayReviewCockpit
          monthlyPlans={monthlyPlans}
          weeks={weeksForUi}
          boms={lineCapacity.enrichedBoms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          onUpdateVendorDeliverySchedules={setVendorDeliverySchedules}
          mondayReviewActions={mondayReviewActions}
          onUpdateMondayReviewActions={setMondayReviewActions}
          planFreezeList={planFreezeList}
          onUpdatePlanFreezeList={setPlanFreezeList}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          onUpdateDeliveryScheduleChangeLogs={setDeliveryScheduleChangeLogs}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          selectedWeekId={selectedWeekId}
          onSelectWeek={setSelectedWeekId}
          onToday={goToToday}
          currentRole={currentRole}
          onSelectRole={setCurrentRole}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          openingStockDate={openingStockDate}
          capacityResult={lineCapacity.capacityResult}
          overThreeShiftsCount={lineCapacity.overThreeShiftsCount}
          canManageLineCapacity={permissions.canManageLineCapacity}
          onToggleSunday={lineCapacity.toggleLineSunday}
          togglingLine={lineCapacity.togglingLine}
          onNavigateToCapacityHeatmap={() => setActiveSubView('operational_line_capacity')}
        />
      )}

      {activeSubView === 'management_loss_report' && (
        <ManagementProductionLossReport
          selectedMonth={selectedMonth}
          setSelectedMonth={handleSelectMonth}
          selectedWeekId={selectedWeekId}
          onSelectWeek={setSelectedWeekId}
          weeks={weeksForUi}
          monthlyPlans={monthlyPlans}
          boms={lineCapacity.enrichedBoms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          planFreezeList={planFreezeList}
          onNavigateToCockpit={() => setActiveSubView('monday_review_cockpit')}
          onNavigateToVendorSchedule={() => setActiveSubView('update_delivery_schedule')}
          onToday={goToToday}
        />
      )}

      {activeSubView === 'performance_dashboard' && (
        <PerformanceDashboard
          monthlyPlans={monthlyPlans}
          weeks={weeksForUi}
          boms={lineCapacity.enrichedBoms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          currentRole={currentRole}
          onNavigateToCockpit={() => setActiveSubView('monday_review_cockpit')}
          onNavigateToRMSupply={() => setActiveSubView('weekly_rm_matrix')}
          onToday={goToToday}
        />
      )}

      {activeSubView === 'update_delivery_schedule' && (
        <VendorScheduleManager
          monthlyPlans={monthlyPlans}
          weeks={weeksForUi}
          boms={boms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          onUpdateVendorDeliverySchedules={setVendorDeliverySchedules}
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          onUpdateDeliveryScheduleChangeLogs={setDeliveryScheduleChangeLogs}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          selectedWeekId={selectedWeekId}
          onSelectWeek={setSelectedWeekId}
          onToday={goToToday}
          currentRole={currentRole}
          onSelectRole={setCurrentRole}
          openingStockDate={openingStockDate}
          planFreezeList={planFreezeList}
          globalSearchTerm={globalSearchTerm}
          canManage={permissions.canManageVendorSchedule}
        />
      )}

      {activeSubView === 'operational_line_capacity' && (
        <OperationalLineCapacityView
          capacityResult={lineCapacity.capacityResult}
          capacityForecast={lineCapacity.capacityForecast}
          weeks={weeksForUi}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          selectedWeekId={selectedWeekId}
          onSelectWeek={setSelectedWeekId}
          onToday={goToToday}
          canManage={permissions.canManageLineCapacity}
          loading={lineCapacity.loading}
          togglingLine={lineCapacity.togglingLine}
          error={lineCapacity.error}
          onClearError={lineCapacity.clearError}
          onToggleSunday={lineCapacity.toggleLineSunday}
          onRefresh={lineCapacity.refresh}
          onNavigateToMaster={() => setActiveSubView('master_line_capacity')}
        />
      )}

      {activeSubView === 'weekly_rm_matrix' && (
        <WeeklyRMSupplyView
          monthlyPlans={monthlyPlans}
          weeks={weeksForUi}
          boms={boms}
          vendorBuyers={vendorBuyers}
          mb51List={mb51List}
          stockList={stockList}
          vendorDeliverySchedules={vendorDeliverySchedules}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          onNavigateToDeliverySchedule={() => setActiveSubView('update_delivery_schedule')}
          openingStockDate={openingStockDate}
          onToday={goToToday}
          globalSearchTerm={globalSearchTerm}
        />
      )}

      {activeSubView === 'weekly_fg_matrix' && (
        <WeeklyFGSupplyView
          monthlyPlans={monthlyPlans}
          weeks={weeksForUi}
          mb51List={mb51List}
          stockList={stockList}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          openingStockDate={openingStockDate}
          onToday={goToToday}
          globalSearchTerm={globalSearchTerm}
        />
      )}

      {activeSubView === 'monthly_define_weeks' && (
        <WeekDefinitionManager
          weeks={weeksForUi}
          onUpdateWeeks={setWeeks}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          onToday={goToToday}
          canManage={permissions.canManageWeekDefinitions}
        />
      )}

      {activeSubView === 'monthly_plan_upload' && (
        <MonthlyPlanManager
          monthlyPlans={monthlyPlans}
          onUpdateMonthlyPlans={setMonthlyPlans}
          weeks={weeksForUi}
          boms={boms}
          selectedMonth={selectedMonth}
          onSelectMonth={handleSelectMonth}
          onToday={goToToday}
          canUpload={permissions.canManageMonthlyPlan}
        />
      )}

      {activeSubView === 'monday_mb51_report' && (
        <MB51ReportManager
          mb51List={mb51List}
          onUpdateMB51={setMb51List}
          weeks={weeksForUi}
          selectedMonth={selectedMonth}
          stockList={stockList}
          openingStockDate={openingStockDate}
          canUpload={permissions.canManageMB51}
        />
      )}

      {activeSubView === 'monday_stock_report' && (
        <StockReportManager
          stockList={stockList}
          onUpdateStock={setStockList}
          openingStockDate={openingStockDate}
          onUpdateOpeningStockDate={setOpeningStockDate}
          globalSearchTerm={globalSearchTerm}
          canUpload={permissions.canManageStock}
        />
      )}

      {activeSubView === 'master_bom' && (
        <BOMMasterManager
          boms={boms}
          onUpdateBoms={setBoms}
          canManage={permissions.canManageBOM}
        />
      )}

      {activeSubView === 'master_fg_headers' && <FGHeaderManager />}
      {activeSubView === 'master_components' && <ComponentManager />}
      {activeSubView === 'master_common_components' && <CommonComponentsDashboard />}

      {activeSubView === 'master_vendor_buyer' && (
        <VendorBuyerManager
          vendorBuyers={vendorBuyers}
          onUpdateVendorBuyers={setVendorBuyers}
          canManage={permissions.canManageVendorBuyer}
        />
      )}

      {activeSubView === 'master_line_capacity' && (
        <LineCapacityMasterManager
          capacityMasters={lineCapacity.capacityMasters}
          onUpdateCapacityMasters={lineCapacity.setCapacityMasters}
          capacityConfig={lineCapacity.capacityConfig}
          onUpdateCapacityConfig={lineCapacity.setCapacityConfig}
          onRefreshCapacity={lineCapacity.refresh}
          canManage={permissions.canManageLineCapacity}
        />
      )}

      {activeSubView === 'audit_log' && (
        <AuditLogView
          deliveryScheduleChangeLogs={deliveryScheduleChangeLogs}
          planFreezeList={planFreezeList}
        />
      )}
    </>
  );
};
