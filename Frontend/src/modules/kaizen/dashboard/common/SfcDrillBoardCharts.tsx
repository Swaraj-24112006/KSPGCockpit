import type { Dispatch, SetStateAction } from 'react';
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
  LabelList,
} from 'recharts';
import { DrillBreadcrumbItem, PowerBiVisualCard, SFC_PALETTE } from './PowerBiVisualCard';

interface SfcDrillBoardChartsProps {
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
  handleDrillUp: () => void;
  handleDrillToLevel: (level: number) => void;
  setDrillLevel: Dispatch<SetStateAction<number>>;
  drillModeActive: boolean;
  setDrillModeActive: Dispatch<SetStateAction<boolean>>;
  drillChartData: any[];
  categoryBreakdown: any[];
  selectedL3: string | null;
  setSelectedL3: Dispatch<SetStateAction<string | null>>;
  handleBarClick: (entry: any) => void;
  activeRecordsCount: number;
  topGroup: any;
}

export function SfcDrillBoardCharts({
  darkTheme, accentColor, currentDimensionLabel, level1Label, level2Label, level3Label,
  metricLabel, metricFormatter, drillLevel, breadcrumbs, handleDrillUp, handleDrillToLevel,
  setDrillLevel, drillModeActive, setDrillModeActive, drillChartData, categoryBreakdown,
  selectedL3, setSelectedL3, handleBarClick, activeRecordsCount, topGroup
}: SfcDrillBoardChartsProps) {
  return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left 8 Cols: Multi-Level Drill-Down Bar & Pareto Line Chart with Direct Data Labels */}
        <PowerBiVisualCard
          className="lg:col-span-8"
          darkTheme={darkTheme}
          title={`Hierarchical Drill-Down by ${currentDimensionLabel}`}
          subtitle={`Click any bar to drill down (${level1Label} → ${level2Label} → ${level3Label} → Owner)`}
          badge={`LEVEL ${drillLevel + 1}/4`}
          accentColor={accentColor}
          drillLevel={drillLevel}
          maxDrillLevel={3}
          drillBreadcrumbs={breadcrumbs}
          onDrillUp={handleDrillUp}
          onDrillToLevel={handleDrillToLevel}
          onExpandNextLevel={() => setDrillLevel(prev => Math.min(3, prev + 1))}
          drillModeActive={drillModeActive}
          onToggleDrillMode={() => setDrillModeActive(prev => !prev)}
          insightText={
            topGroup
              ? `Topper ${currentDimensionLabel}: "${topGroup.name}" leads with ${topGroup.count} records (${topGroup.cumulativePct}% cumulative share).`
              : 'No records match current filter.'
          }
          insightHighlight={`${activeRecordsCount} Records Active`}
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
                    stroke={darkTheme ? '#1e293b' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fill: darkTheme ? '#cbd5e1' : '#051C2C'
                    }}
                    interval={0}
                    angle={drillChartData.length > 5 ? -15 : 0}
                    textAnchor={drillChartData.length > 5 ? 'end' : 'middle'}
                    height={isExpanded ? 56 : 42}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fill: darkTheme ? '#94a3b8' : '#475569'
                    }}
                    allowDecimals={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fill: '#D97706'
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                          <div className="font-black text-sky-300 border-b border-slate-700 pb-1">
                            {d.name}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-300">Total Count:</span>
                            <span className="font-bold tabular-nums">{d.count}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-emerald-400">Completed:</span>
                            <span className="font-bold tabular-nums">{d.completed}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-amber-400">Open / In-Prog:</span>
                            <span className="font-bold tabular-nums">{d.inProgress + d.open}</span>
                          </div>
                          <div className="flex justify-between gap-4 border-t border-slate-700 pt-1">
                            <span className="text-sky-300">{metricLabel}:</span>
                            <span className="font-bold tabular-nums">{metricFormatter(d.metricDisplay)}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine yAxisId="right" y={80} stroke="#D97706" strokeDasharray="4 4" />
                  <Bar
                    yAxisId="left"
                    dataKey="count"
                    name="Total Count"
                    fill="#005EB8"
                    maxBarSize={isExpanded ? 96 : 52}
                    radius={[5, 5, 0, 0]}
                    cursor="pointer"
                    onClick={(data) => handleBarClick(data)}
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
                        fill: darkTheme ? '#ffffff' : '#051C2C',
                        fontSize: isExpanded ? 15 : 11,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativePct"
                    name="Pareto Cumulative %"
                    stroke="#D97706"
                    strokeWidth={isExpanded ? 3.5 : 2.5}
                    dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </PowerBiVisualCard>

        {/* Right 4 Cols: Category Donut & In-Cell Data Bar Matrix */}
        <PowerBiVisualCard
          className="lg:col-span-4"
          darkTheme={darkTheme}
          title={`${level3Label} Share`}
          badge="SHARE + MATRIX"
          accentColor="emerald"
          insightText={`Click any ${level3Label} row to filter the entire analytics board.`}
          insightHighlight={`${categoryBreakdown.length} Segments`}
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
                        if (!entry?.name) return;
                        setSelectedL3(prev => (prev === entry.name ? null : entry.name));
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
                      onClick={() => setSelectedL3(prev => (prev === cat.name ? null : cat.name))}
                      className={`w-full flex items-center justify-between ${
                        isExpanded ? 'px-4 py-3 rounded-xl text-sm' : 'px-2.5 py-1 rounded text-xs'
                      } font-mono transition cursor-pointer border ${
                        isSelected
                          ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                          : darkTheme
                          ? 'bg-[#0b1728] hover:bg-slate-800 text-slate-200 border-slate-800'
                          : 'bg-[#F8FAFC] hover:bg-slate-100 text-[#051C2C] border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`${isExpanded ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5'} rounded-xs shrink-0`} style={{ backgroundColor: cat.color }} />
                        <span className="truncate font-bold">{cat.name}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {isExpanded && (
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden hidden sm:block">
                            <div className="h-full rounded-full" style={{ width: `${cat.pct}%`, backgroundColor: cat.color }} />
                          </div>
                        )}
                        <span className="font-black">{cat.count}</span>
                        <span className={`${isExpanded ? 'text-xs' : 'text-xs'} opacity-75`}>({cat.pct}%)</span>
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
