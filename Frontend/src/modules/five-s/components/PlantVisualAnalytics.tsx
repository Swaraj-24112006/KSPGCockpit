import React from 'react';
import { BarChart3, Download, Flame, Map as MapIcon, Radar, TrendingUp } from 'lucide-react';
import { Button, Card } from '../../../ui';
import type { DashboardSummary, ZoneCode } from '../types';
import { FloorMapPanel } from './FloorMapPanel';
import { MinifactoryHeatMap } from './MinifactoryHeatMap';
import { StatusBarsChart } from './StatusBarsChart';
import { TargetRadarChart } from './TargetRadarChart';
import { TrendChart } from './TrendChart';

export type AnalyticsChartView = 'FLOOR_MAP' | 'BAR_STATUS' | 'HEAT_MAP' | 'RADAR' | 'MNG_TREND';

interface PlantVisualAnalyticsProps {
  dashboard: DashboardSummary;
  activeView: AnalyticsChartView;
  canExportCsv?: boolean;
  onChangeView: (view: AnalyticsChartView) => void;
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
  onExportCsv: () => void;
}

export const PlantVisualAnalytics: React.FC<PlantVisualAnalyticsProps> = ({
  dashboard,
  activeView,
  canExportCsv = true,
  onChangeView,
  onSelectSubLine,
  onExportCsv,
}) => {
  const tabs: Array<{ id: AnalyticsChartView; label: string; icon: typeof MapIcon }> = [
    { id: 'FLOOR_MAP', label: 'Plant floor map', icon: MapIcon },
    { id: 'BAR_STATUS', label: '5S status bars', icon: BarChart3 },
    { id: 'HEAT_MAP', label: 'Score heat map', icon: Flame },
    { id: 'RADAR', label: 'Pillar radar', icon: Radar },
    { id: 'MNG_TREND', label: 'Trend report', icon: TrendingUp },
  ];

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              icon={tab.icon}
              variant={activeView === tab.id ? 'primary' : 'secondary'}
              onClick={() => onChangeView(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        {canExportCsv && (
          <Button type="button" size="sm" variant="secondary" icon={Download} onClick={onExportCsv}>
            Export CSV
          </Button>
        )}
      </div>

      {activeView === 'FLOOR_MAP' && (
        <FloorMapPanel
          floorMap={dashboard.floor_map}
          overallScore={dashboard.counts.overall_plant_score}
          onSelectSubLine={onSelectSubLine}
        />
      )}
      {activeView === 'BAR_STATUS' && (
        <StatusBarsChart floorMap={dashboard.floor_map} onSelectSubLine={onSelectSubLine} />
      )}
      {activeView === 'HEAT_MAP' && (
        <div className="p-3">
          <MinifactoryHeatMap heatMap={dashboard.heat_map} onSelectSubLine={onSelectSubLine} />
        </div>
      )}
      {activeView === 'RADAR' && <TargetRadarChart radar={dashboard.radar} />}
      {activeView === 'MNG_TREND' && (
        <TrendChart trends={dashboard.trends} counts={dashboard.counts} />
      )}
    </Card>
  );
};
