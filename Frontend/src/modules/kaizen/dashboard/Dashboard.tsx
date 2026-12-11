import { CheckCircle2 } from 'lucide-react';
import { Kaizen } from '../../../types';
import { useDashboardState } from './useDashboardState';
import { DashboardTopSection } from './DashboardTopSection';
import { DashboardKpiAndYoyRow } from './DashboardKpiAndYoyRow';
import { DashboardDrillAndDonutsRow } from './DashboardDrillAndDonutsRow';
import { DashboardEmployeeRow } from './DashboardEmployeeRow';
import { DashboardMatrixAndRegister } from './DashboardMatrixAndRegister';
import { Pre2026BaselineModal } from './Pre2026BaselineModal';
import { EmployeeDossierModal } from './EmployeeDossierModal';

export type { Pre2026HistoricalRow } from './dashboardHelpers';

interface DashboardProps {
  kaizens?: Kaizen[];
  onSelectKaizen?: (kaizen: Kaizen) => void;
  onNavigateToPresentation?: () => void;
  onNavigateToGamification?: () => void;
  onNavigateToTab?: (tab: any) => void;
  userRole?: any;
}

export default function Dashboard({
  kaizens = [],
  onSelectKaizen = () => {},
}: DashboardProps) {
  const s = useDashboardState(kaizens);

  return (
    <div className={`min-h-screen transition-colors duration-200 font-sans ${
      s.darkTheme ? 'bg-[#060E1A] text-white' : 'bg-[#F4F6F9] text-[#051C2C]'
    }`}>
      <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-4 space-y-4">
        {s.templateToast && (
          <div className="fixed top-4 right-4 z-[10000] bg-[#051C2C] text-white border-l-4 border-l-[#0D9488] px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs font-mono font-bold">
            <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />
            <span>{s.templateToast}</span>
          </div>
        )}

        <DashboardTopSection
          darkTheme={s.darkTheme}
          setDarkTheme={s.setDarkTheme}
          hasActiveFilters={s.hasActiveFilters}
          handleResetAll={s.handleResetAll}
          isLiveLoading={s.isLiveLoading}
          fetchRealTimeKaizens={s.fetchRealTimeKaizens}
          handleDownloadPre2026Template={s.handleDownloadPre2026Template}
          selectedYear={s.selectedYear}
          setSelectedYear={s.setSelectedYear}
          selectedDept={s.selectedDept}
          setSelectedDept={s.setSelectedDept}
          selectedPillar={s.selectedPillar}
          setSelectedPillar={s.setSelectedPillar}
          selectedEmployee={s.selectedEmployee}
          setSelectedEmployee={s.setSelectedEmployee}
          setInspectEmployeeModal={s.setInspectEmployeeModal}
          combinedYearlySeries={s.combinedYearlySeries}
          top3EmployeeToppers={s.top3EmployeeToppers}
          minifactoryToppers={s.minifactoryToppers}
          top3RoiKaizens={s.top3RoiKaizens}
          selectedStaticRow={s.selectedStaticRow}
          onSelectKaizen={onSelectKaizen}
        />

        <DashboardKpiAndYoyRow
          darkTheme={s.darkTheme}
          totalCount={s.totalCount}
          implementedCount={s.implementedCount}
          implRatePct={s.implRatePct}
          totalSavings={s.totalSavings}
          avgSavingsPerSheet={s.avgSavingsPerSheet}
          live2026Stats={s.live2026Stats}
          pendingCount={s.pendingCount}
          fiveMCompliancePct={s.fiveMCompliancePct}
          fiveMClosedCount={s.fiveMClosedCount}
          combinedYearlySeries={s.combinedYearlySeries}
          selectedYear={s.selectedYear}
          setSelectedYear={s.setSelectedYear}
          setShowTemplateModal={s.setShowTemplateModal}
        />

        <DashboardDrillAndDonutsRow
          darkTheme={s.darkTheme}
          drillLevel={s.drillLevel}
          drillDept={s.drillDept}
          drillArea={s.drillArea}
          drillMachine={s.drillMachine}
          drillBreadcrumbs={s.drillBreadcrumbs}
          handleDrillUp={s.handleDrillUp}
          handleDrillToLevel={s.handleDrillToLevel}
          setDrillLevel={s.setDrillLevel}
          drillModeActive={s.drillModeActive}
          setDrillModeActive={s.setDrillModeActive}
          drillChartData={s.drillChartData}
          totalCount={s.totalCount}
          handleDrillBarClick={s.handleDrillBarClick}
          deptDonutData={s.deptDonutData}
          pqcdsmDonutData={s.pqcdsmDonutData}
          statusDonutData={s.statusDonutData}
          selectedDept={s.selectedDept}
          setSelectedDept={s.setSelectedDept}
          selectedPillar={s.selectedPillar}
          setSelectedPillar={s.setSelectedPillar}
          selectedStatus={s.selectedStatus}
          setSelectedStatus={s.setSelectedStatus}
        />

        <DashboardEmployeeRow
          darkTheme={s.darkTheme}
          employeeLeaderboard={s.employeeLeaderboard}
          selectedEmployee={s.selectedEmployee}
          setSelectedEmployee={s.setSelectedEmployee}
          setInspectEmployeeModal={s.setInspectEmployeeModal}
        />

        <DashboardMatrixAndRegister
          darkTheme={s.darkTheme}
          activeDecompDept={s.activeDecompDept}
          activeDecompArea={s.activeDecompArea}
          decompMachines={s.decompMachines}
          totalSavings={s.totalSavings}
          deptDonutData={s.deptDonutData}
          setDecompDept={s.setDecompDept}
          setDecompArea={s.setDecompArea}
          decompAreas={s.decompAreas}
          onSelectKaizen={onSelectKaizen}
          deptMatrixRows={s.deptMatrixRows}
          maxDeptSavings={s.maxDeptSavings}
          selectedDept={s.selectedDept}
          setSelectedDept={s.setSelectedDept}
          filteredKaizens={s.filteredKaizens}
        />
      </div>

      <Pre2026BaselineModal
        showTemplateModal={s.showTemplateModal}
        setShowTemplateModal={s.setShowTemplateModal}
        handleDownloadPre2026Template={s.handleDownloadPre2026Template}
        fileInputRef={s.fileInputRef}
        handleUploadPre2026Csv={s.handleUploadPre2026Csv}
        kaizensCount={kaizens.length}
        live2026Stats={s.live2026Stats}
        draftPre2026={s.draftPre2026}
        setDraftPre2026={s.setDraftPre2026}
        handleResetDefaultBaseline={s.handleResetDefaultBaseline}
        top3EmployeeToppers={s.top3EmployeeToppers}
        handleSaveDraftBaseline={s.handleSaveDraftBaseline}
      />

      <EmployeeDossierModal
        inspectedEmployeeObj={s.inspectedEmployeeObj}
        setInspectEmployeeModal={s.setInspectEmployeeModal}
        onSelectKaizen={onSelectKaizen}
        setSelectedEmployee={s.setSelectedEmployee}
      />
    </div>
  );
}
