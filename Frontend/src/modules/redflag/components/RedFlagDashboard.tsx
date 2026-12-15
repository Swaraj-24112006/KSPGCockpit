import React from 'react';
import { RedFlag } from '../../../types';
import { useRedFlagDashboard } from '../hooks/useRedFlagDashboard';
import { RedFlagDashboardFilters } from './dashboard/RedFlagDashboardFilters';
import { RedFlagDashboardKpiRow, RedFlagDashboardWorkflow } from './dashboard/RedFlagDashboardWorkflow';
import { RedFlagDashboardMatrix } from './dashboard/RedFlagDashboardMatrix';
import {
  RedFlagDashboardParetoSection,
  RedFlagDashboardSustenanceSection
} from './dashboard/RedFlagDashboardPareto';

interface RedFlagDashboardProps {
  redFlags: RedFlag[];
  onSelectRedFlag?: (rf: RedFlag) => void;
  onNavigateToTab?: (tab: string) => void;
  onOpenWorkflowStage?: (rf: RedFlag | null, stage: 'initiator' | 'target' | 'quality') => void;
}

export default function RedFlagDashboard({
  redFlags,
  onSelectRedFlag,
  onNavigateToTab,
  onOpenWorkflowStage
}: RedFlagDashboardProps) {
  const d = useRedFlagDashboard(redFlags);

  return (
    <div className="space-y-6">
      <RedFlagDashboardFilters
        redFlags={redFlags}
        filteredFlags={d.filteredFlags}
        plantFilter={d.plantFilter}
        setPlantFilter={d.setPlantFilter}
        originatorDeptFilter={d.originatorDeptFilter}
        setOriginatorDeptFilter={d.setOriginatorDeptFilter}
        targetDeptFilter={d.targetDeptFilter}
        setTargetDeptFilter={d.setTargetDeptFilter}
        defectTypeFilter={d.defectTypeFilter}
        setDefectTypeFilter={d.setDefectTypeFilter}
        category5MFilter={d.category5MFilter}
        setCategory5MFilter={d.setCategory5MFilter}
        severityFilter={d.severityFilter}
        setSeverityFilter={d.setSeverityFilter}
        statusFilter={d.statusFilter}
        setStatusFilter={d.setStatusFilter}
        viewMode={d.viewMode}
        setViewMode={d.setViewMode}
        resetFilters={d.resetFilters}
      />

      <RedFlagDashboardKpiRow
        totalCount={d.totalCount}
        criticalCount={d.criticalCount}
        stage1PendingTargetCount={d.stage1PendingTargetCount}
        timeGapAvgLabel={d.timeGapStats.avgLabel}
        timeGapSlaPct={d.timeGapStats.slaCompliancePct}
        totalQuarantinedWIP={d.totalQuarantinedWIP}
        totalSortingInspected={d.totalSortingInspected}
        stage2PendingQualityCount={d.stage2PendingQualityCount}
        inSustenanceCount={d.inSustenanceCount}
        closedCount={d.closedCount}
        sustenancePassRate={d.sustenancePassRate}
        linkedPpsrCount={d.linkedPpsrCount}
        linkedKaizenCount={d.linkedKaizenCount}
        linkedFiveSCount={d.linkedFiveSCount}
      />

      {(d.viewMode === 'all' || d.viewMode === 'workflow') && (
        <RedFlagDashboardWorkflow
          filteredFlags={d.filteredFlags}
          totalCount={d.totalCount}
          stage1PendingTargetCount={d.stage1PendingTargetCount}
          stage2VerifiedContainmentCount={d.stage2VerifiedContainmentCount}
          inSustenanceCount={d.inSustenanceCount}
          containmentRate={d.containmentRate}
          totalQuarantinedWIP={d.totalQuarantinedWIP}
          totalSortingInspected={d.totalSortingInspected}
          totalSortingOk={d.totalSortingOk}
          totalSortingRejected={d.totalSortingRejected}
          timeGapStats={d.timeGapStats}
          onOpenWorkflowStage={onOpenWorkflowStage}
        />
      )}

      {(d.viewMode === 'all' || d.viewMode === 'matrix' || d.viewMode === 'workflow') && (
        <RedFlagDashboardMatrix
          targetPersonStats={d.targetPersonStats}
          departments={d.departments}
          crossMatrix={d.crossMatrix}
          originatorDeptFilter={d.originatorDeptFilter}
          targetDeptFilter={d.targetDeptFilter}
          onSelectPair={(origDept, tgtDept) => {
            const isSelected = d.originatorDeptFilter === origDept && d.targetDeptFilter === tgtDept;
            d.setOriginatorDeptFilter(isSelected ? 'ALL' : origDept);
            d.setTargetDeptFilter(isSelected ? 'ALL' : tgtDept);
          }}
        />
      )}

      {(d.viewMode === 'all' || d.viewMode === 'pareto') && (
        <RedFlagDashboardParetoSection
          pareto5M={d.pareto5M}
          defectTypeStats={d.defectTypeStats}
          stationHotspots={d.stationHotspots}
          defectTypeFilter={d.defectTypeFilter}
          onToggleDefectType={(t) => d.setDefectTypeFilter(d.defectTypeFilter === t ? 'ALL' : t)}
        />
      )}

      {(d.viewMode === 'all' || d.viewMode === 'sustenance') && (
        <RedFlagDashboardSustenanceSection
          filteredFlags={d.filteredFlags}
          m1Checked={d.m1Checked}
          m1Passed={d.m1Passed}
          m2Checked={d.m2Checked}
          m2Passed={d.m2Passed}
          m3Checked={d.m3Checked}
          m3Passed={d.m3Passed}
          closedCount={d.closedCount}
          onNavigateToTab={onNavigateToTab}
          onOpenWorkflowStage={onOpenWorkflowStage}
          onSelectRedFlag={onSelectRedFlag}
        />
      )}
    </div>
  );
}
