import React from 'react';
import { PpsrReport } from '../../types';
import type { Pre2026PpsrHistoricalRow } from './components/dashboard/ppsrDashboardUtils';
import { usePpsrDashboardData } from './hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from './hooks/usePpsrDashboardAnalytics';
import { PpsrDashboardRibbon } from './components/dashboard/PpsrDashboardRibbon';
import { PpsrDashboardPodiumAndKpis } from './components/dashboard/PpsrDashboardPodiumAndKpis';
import { PpsrDashboardYoYCharts } from './components/dashboard/PpsrDashboardYoYCharts';
import { PpsrDashboardMonthlyVelocity } from './components/dashboard/PpsrDashboardMonthlyVelocity';
import { PpsrDashboardDrillAndDonuts } from './components/dashboard/PpsrDashboardDrillAndDonuts';
import { PpsrDashboardLeaderAndMatrix } from './components/dashboard/PpsrDashboardLeaderAndMatrix';
import { PpsrDashboardLiveRegister } from './components/dashboard/PpsrDashboardLiveRegister';
import { PpsrDashboardTemplateModal } from './components/dashboard/PpsrDashboardTemplateModal';
import { PpsrDashboardLeaderModal } from './components/dashboard/PpsrDashboardLeaderModal';

export type { Pre2026PpsrHistoricalRow };

interface PpsrDashboardProps {
  reports: PpsrReport[];
  selectedReport: PpsrReport | null;
  onSelectReport: (report: PpsrReport) => void;
  onInspectReport?: (report: PpsrReport) => void;
  onPresentReport?: (report: PpsrReport) => void;
  onNavigateToTab?: (tab: 'dashboard' | 'initiate' | 'drafts' | 'meeting' | 'cft-awards' | 'register') => void;
}

export const PpsrDashboard: React.FC<PpsrDashboardProps> = ({
  reports,
  selectedReport,
  onSelectReport,
  onInspectReport,
  onPresentReport,
  onNavigateToTab
}) => {
  const data = usePpsrDashboardData(reports);
  const analytics = usePpsrDashboardAnalytics({
    liveReports: data.liveReports,
    pre2026Data: data.pre2026Data,
    selectedYear: data.selectedYear,
    selectedPlant: data.selectedPlant,
    selectedStatus: data.selectedStatus,
    selected6MPillar: data.selected6MPillar,
    selectedLeader: data.selectedLeader,
    selectedVelocityYear: data.selectedVelocityYear,
    drillLevel: data.drillLevel,
    setDrillLevel: data.setDrillLevel,
    drillPlant: data.drillPlant,
    setDrillPlant: data.setDrillPlant,
    drillStation: data.drillStation,
    setDrillStation: data.setDrillStation,
    drillComponent: data.drillComponent,
    setDrillComponent: data.setDrillComponent,
    drillModeActive: data.drillModeActive,
    setSelectedPlant: data.setSelectedPlant,
    setSelectedLeader: data.setSelectedLeader,
    decompPlant: data.decompPlant,
    decompStation: data.decompStation,
    inspectLeaderModal: data.inspectLeaderModal
  });

  return (
    <div className={`rounded-2xl transition-colors duration-200 font-sans ${
      data.darkTheme ? 'bg-[#060E1A] text-white p-3 sm:p-5' : 'bg-[#F4F6F9] text-[#051C2C] p-3 sm:p-5'
    }`}>
      <div className="max-w-[1600px] mx-auto space-y-4">
        <PpsrDashboardRibbon data={data} analytics={analytics} />

        <PpsrDashboardPodiumAndKpis
          data={data}
          analytics={analytics}
          onSelectReport={onSelectReport}
          onInspectReport={onInspectReport}
        />

        <PpsrDashboardYoYCharts data={data} analytics={analytics} />

        <PpsrDashboardMonthlyVelocity data={data} analytics={analytics} />

        <PpsrDashboardDrillAndDonuts data={data} analytics={analytics} />

        <PpsrDashboardLeaderAndMatrix
          data={data}
          analytics={analytics}
          onSelectReport={onSelectReport}
          onInspectReport={onInspectReport}
        />

        <PpsrDashboardLiveRegister
          data={data}
          analytics={analytics}
          selectedReport={selectedReport}
          onSelectReport={onSelectReport}
          onInspectReport={onInspectReport}
          onPresentReport={onPresentReport}
          onNavigateToTab={onNavigateToTab}
        />
      </div>

      <PpsrDashboardTemplateModal data={data} analytics={analytics} />

      <PpsrDashboardLeaderModal
        data={data}
        analytics={analytics}
        onSelectReport={onSelectReport}
        onInspectReport={onInspectReport}
      />
    </div>
  );
};

export default PpsrDashboard;
