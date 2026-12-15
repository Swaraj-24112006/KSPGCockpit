import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  ReferenceLine,
  LabelList
} from 'recharts';
import { DrillBreadcrumbItem, PowerBiVisualCard, SFC_PALETTE } from './SfcPowerBiCard';

interface DrillChartRow {
  name: string;
  count: number;
  completed: number;
  inProgress: number;
  open: number;
  metricDisplay: number;
  cumulativePct: number;
}

interface CategoryBreakdownRow {
  name: string;
  count: number;
  pct: number;
  color: string;
}

interface SfcPowerBiDrillChartsProps {
  darkTheme: boolean;
  accentColor: 'emerald' | 'indigo' | 'sky' | 'amber' | 'rose' | 'violet';
  currentDimensionLabel: string;
  level1Label: string;
  level2Label: string;
  level3Label: string;
  metricLabel: string;
  metricFormatter: (val: number) => string;
  drillLevel: number;
  breadcrumbs: DrillBreadcrumbItem[];
  drillModeActive: boolean;
  onDrillUp: () => void;
  onDrillToLevel: (level: number) => void;
  onExpandNextLevel: () => void;
  onToggleDrillMode: () => void;
  drillChartData: DrillChartRow[];
  categoryBreakdown: CategoryBreakdownRow[];
  activeRecordsCount: number;
  selectedL3: string | null;
  onBarClick: (entry: any) => void;
  onToggleL3: (name: string) => void;
}

export function SfcPowerBiDrillCharts({
  darkTheme,
  accentColor,
  currentDimensionLabel,
  level1Label,
  level2Label,
  level3Label,
  metricLabel,
  metricFormatter,
  drillLevel,
  breadcrumbs,
  drillModeActive,
  onDrillUp,
  onDrillToLevel,
  onExpandNextLevel,
  onToggleDrillMode,
  drillChartData,
  categoryBreakdown,
  activeRecordsCount,
  selectedL3,
  onBarClick,
  onToggleL3
}: SfcPowerBiDrillChartsProps) {
  const topGroup = drillChartData[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PowerBiVisualCard
        className="lg:col-span-8"
        darkTheme={darkTheme}
        title={`Hierarchical drill-down by ${currentDimensionLabel}`}
        subtitle={`Click any bar to drill down (${level1Label} → ${level2Label} → ${level3Label} → Owner)`}
        badge={`Level ${drillLevel + 1} / 4`}
        accentColor={accentColor}
        drillLevel={drillLevel}
        maxDrillLevel={3}
        drillBreadcrumbs={breadcrumbs}
        onDrillUp={onDrillUp}
        onDrillToLevel={onDrillToLevel}
        onExpandNextLevel={onExpandNextLevel}
        drillModeActive={drillModeActive}
        onToggleDrillMode={onToggleDrillMode}
        insightText={
          topGroup
            ? `Top ${currentDimensionLabel}: "${topGroup.name}" with ${topGroup.count} records (${topGroup.cumulativePct}% cumulative share).`
            : 'No records match current filter.'
        }
        insightHighlight={`${activeRecordsCount} active`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[520px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={drillChartData}
                margin={{
                  top: isExpanded ? 32 : 18,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -12,
                  bottom: isExpanded ? 36 : 20
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-line)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fontSize: isExpanded ? 13 : 12,
                    fontWeight: 500,
                    fill: 'var(--color-ink)'
                  }}
                  interval={0}
                  angle={drillChartData.length > 5 ? -15 : 0}
                  textAnchor={drillChartData.length > 5 ? 'end' : 'middle'}
                  height={isExpanded ? 56 : 42}
                />
                <YAxis
                  yAxisId="left"
                  tick={{
                    fontSize: isExpanded ? 13 : 12,
                    fill: 'var(--color-ink-muted)'
                  }}
                  allowDecimals={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{
                    fontSize: isExpanded ? 13 : 12,
                    fill: 'var(--color-warn)'
                  }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-raised text-xs space-y-1">
                        <div className="font-semibold text-ink border-b border-line pb-1">
                          {d.name}
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">Total count:</span>
                          <span className="font-semibold tabular-nums">{d.count}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ok-ink">Completed:</span>
                          <span className="font-semibold tabular-nums">{d.completed}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-warn-ink">Open / In-progress:</span>
                          <span className="font-semibold tabular-nums">{d.inProgress + d.open}</span>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-line pt-1">
                          <span className="text-brand-ink">{metricLabel}:</span>
                          <span className="font-semibold tabular-nums">{metricFormatter(d.metricDisplay)}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine yAxisId="right" y={80} stroke="var(--color-warn)" strokeDasharray="4 4" />
                <Bar
                  yAxisId="left"
                  dataKey="count"
                  name="Total Count"
                  fill="var(--color-brand)"
                  maxBarSize={isExpanded ? 96 : 52}
                  radius={[5, 5, 0, 0]}
                  cursor="pointer"
                  onClick={(data) => onBarClick(data)}
                >
                  {drillChartData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={SFC_PALETTE.categorical[idx % SFC_PALETTE.categorical.length]}
                    />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="top"
                    style={{
                      fill: 'var(--color-ink)',
                      fontSize: isExpanded ? 14 : 12,
                      fontWeight: 600
                    }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulativePct"
                  name="Pareto Cumulative %"
                  stroke="var(--color-warn)"
                  strokeWidth={isExpanded ? 3.5 : 2.5}
                  dot={{ r: isExpanded ? 6 : 4, fill: 'var(--color-warn)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PowerBiVisualCard>

      <PowerBiVisualCard
        className="lg:col-span-4"
        darkTheme={darkTheme}
        title={`${level3Label} share`}
        badge="Share"
        accentColor="emerald"
        insightText={`Click any ${level3Label} row to filter the analytics board.`}
        insightHighlight={`${categoryBreakdown.length} segments`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full' : 'space-y-3 flex-1 flex flex-col justify-between'}>
            <div className={isExpanded ? 'lg:col-span-7 flex-1 min-h-[420px] h-full w-full relative flex flex-col' : 'h-40 w-full relative'}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={isExpanded ? '44%' : '48%'}
                    outerRadius={isExpanded ? '76%' : '82%'}
                    paddingAngle={2}
                    label={
                      isExpanded
                        ? ({ name, count, pct }: any) => `${name}: ${count} (${pct}%)`
                        : false
                    }
                    labelLine={isExpanded}
                    onClick={(entry) => {
                      if (entry?.name) onToggleL3(String(entry.name));
                    }}
                    className="cursor-pointer"
                  >
                    {categoryBreakdown.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        opacity={selectedL3 && selectedL3 !== entry.name ? 0.25 : 1}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: any, name: any) => [`${val} records`, name]} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className={isExpanded ? 'lg:col-span-5 space-y-2.5 overflow-y-auto pr-2 flex flex-col justify-center' : 'space-y-1 max-h-28 overflow-y-auto pr-1'}>
              {categoryBreakdown.map(cat => {
                const isSelected = selectedL3 === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => onToggleL3(cat.name)}
                    className={`w-full flex items-center justify-between ${
                      isExpanded ? 'px-4 py-3 rounded-lg text-sm' : 'px-2.5 py-1.5 rounded-md text-xs'
                    } transition cursor-pointer border ${
                      isSelected
                        ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                        : 'bg-sunken hover:bg-surface text-ink border-line'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className={`${isExpanded ? 'w-3 h-3' : 'w-2.5 h-2.5'} rounded-xs shrink-0`} style={{ backgroundColor: cat.color }} />
                      <span className="truncate font-medium">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-semibold">{cat.count}</span>
                      <span className="text-xs text-ink-muted">({cat.pct}%)</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </PowerBiVisualCard>
    </div>
  );
}
