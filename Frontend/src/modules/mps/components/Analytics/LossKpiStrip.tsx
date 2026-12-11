import React from 'react';
import { Stat } from '../../../../ui';
import { ManagementLossSummary } from '../../utils/managementLossEngine';

interface LossKpiStripProps {
  reportData: ManagementLossSummary;
}

export const LossKpiStrip: React.FC<LossKpiStripProps> = ({ reportData }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      <Stat
        label="Production loss"
        value={`${reportData.totalProductionLossFGUnits.toLocaleString()} units`}
        tone="danger"
        hint="Unbuildable volume this week across assembly lines"
      />

      <Stat
        label="Financial loss at risk"
        value={`₹ ${(reportData.totalFinancialLossINR / 100000).toFixed(2)} L`}
        tone="warn"
        hint="Finished goods revenue at risk from OEM line starvation"
      />

      <Stat
        label="Critical bottlenecks"
        value={`${reportData.criticalItems.length} components`}
        tone={reportData.criticalItems.length > 0 ? 'danger' : 'neutral'}
        hint={`Out of ${reportData.allTrackedComponentsCount} active BOM components in production`}
      />

      <Stat
        label="Line stoppage risk"
        value={`${reportData.totalShiftsAtRisk} shifts`}
        tone={reportData.totalShiftsAtRisk > 0 ? 'warn' : 'neutral'}
        hint={`~${reportData.totalShiftsAtRisk * 8} assembly hours across ${reportData.impactedAssemblyLines.length} lines`}
      />

      <Stat
        label="Recoverable via action"
        value={`${reportData.totalRecoverableUnitsWithAction.toLocaleString()} FGs`}
        tone="ok"
        hint={`₹ ${(reportData.totalRecoverableValueINR / 100000).toFixed(2)} L saved with emergency expediting`}
      />
    </div>
  );
};
