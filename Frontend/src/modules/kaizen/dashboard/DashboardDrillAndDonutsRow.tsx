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
  LabelList,
} from 'recharts';
import { cx } from '../../../lib/cx';
import { PowerBiVisualCard, DrillBreadcrumbItem, SFC_PALETTE } from './common/SfcPowerBiShared';

interface DashboardDrillAndDonutsRowProps {
  darkTheme: boolean;
  drillLevel: number;
  drillDept: string | null;
  drillArea: string | null;
  drillMachine: string | null;
  drillBreadcrumbs: DrillBreadcrumbItem[];
  handleDrillUp: () => void;
  handleDrillToLevel: (lvl: number) => void;
  setDrillLevel: React.Dispatch<React.SetStateAction<number>>;
  drillModeActive: boolean;
  setDrillModeActive: React.Dispatch<React.SetStateAction<boolean>>;
  drillChartData: any[];
  totalCount: number;
  handleDrillBarClick: (entry: any) => void;
  deptDonutData: any[];
  pqcdsmDonutData: any[];
  statusDonutData: any[];
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  selectedPillar: string;
  setSelectedPillar: React.Dispatch<React.SetStateAction<string>>;
  selectedStatus: string;
  setSelectedStatus: React.Dispatch<React.SetStateAction<string>>;
}

export function DashboardDrillAndDonutsRow(props: DashboardDrillAndDonutsRowProps) {
  const {
    darkTheme,
    drillLevel,
    drillDept,
    drillArea,
    drillMachine,
    drillBreadcrumbs,
    handleDrillUp,
    handleDrillToLevel,
    setDrillLevel,
    drillModeActive,
    setDrillModeActive,
    drillChartData,
    totalCount,
    handleDrillBarClick,
    deptDonutData,
    pqcdsmDonutData,
    statusDonutData,
    selectedDept,
    setSelectedDept,
    selectedPillar,
    setSelectedPillar,
    selectedStatus,
    setSelectedStatus,
  } = props;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PowerBiVisualCard
        className="lg:col-span-7"
        darkTheme={darkTheme}
        title={`3. 4-Level drill-down (${
          drillLevel === 0
            ? 'By Minifactory'
            : drillLevel === 1
              ? `Lines in ${drillDept}`
              : drillLevel === 2
                ? `Stations in ${drillArea}`
                : `Contributors on ${drillMachine}`
        })`}
        badge={`Level ${drillLevel + 1}/4`}
        accentColor="sky"
        drillLevel={drillLevel}
        maxDrillLevel={3}
        drillBreadcrumbs={drillBreadcrumbs}
        onDrillUp={handleDrillUp}
        onDrillToLevel={handleDrillToLevel}
        onExpandNextLevel={() => setDrillLevel((prev) => Math.min(3, prev + 1))}
        drillModeActive={drillModeActive}
        onToggleDrillMode={() => setDrillModeActive((prev) => !prev)}
        insightText={
          drillChartData[0]
            ? `Leading segment "${drillChartData[0].name}" has ${drillChartData[0].total} Kaizens (₹${drillChartData[0].savingsLakh}L saved).`
            : 'Click Reset filters to restore full hierarchy.'
        }
        insightHighlight={`${totalCount} active sheets`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={drillChartData}
                margin={{
                  top: isExpanded ? 32 : 20,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -12,
                  bottom: isExpanded ? 36 : 20,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fontWeight: 500, fill: 'var(--color-ink)' }}
                  interval={0}
                  angle={drillChartData.length > 5 ? -15 : 0}
                  textAnchor={drillChartData.length > 5 ? 'end' : 'middle'}
                  height={isExpanded ? 60 : 45}
                />
                <YAxis
                  yAxisId="left"
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12, fill: 'var(--color-warn)' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-overlay text-xs space-y-1">
                        <div className="font-semibold border-b border-line pb-1">{d.name}</div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">Total Kaizens</span>
                          <span className="font-semibold tabular-nums">{d.total}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ok-ink">Implemented</span>
                          <span className="font-semibold tabular-nums">{d.implemented}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-warn-ink">Cost saved</span>
                          <span className="font-semibold tabular-nums">₹{d.savingsLakh}L</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine yAxisId="right" y={80} stroke="var(--color-warn)" strokeDasharray="4 4" />
                <Bar
                  yAxisId="left"
                  dataKey="total"
                  name="Total Kaizens"
                  maxBarSize={isExpanded ? 100 : 54}
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => handleDrillBarClick(d)}
                >
                  {drillChartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={SFC_PALETTE.categorical[index % SFC_PALETTE.categorical.length]}
                    />
                  ))}
                  <LabelList
                    dataKey="total"
                    position="top"
                    style={{ fill: 'var(--color-ink)', fontSize: isExpanded ? 14 : 12, fontWeight: 600 }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cumulativePct"
                  name="Cumulative Pareto %"
                  stroke="var(--color-warn)"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: 'var(--color-warn)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PowerBiVisualCard>

      <PowerBiVisualCard
        className="lg:col-span-5"
        darkTheme={darkTheme}
        title="4. Distribution (Zone · PQCDSM · Status)"
        badge="Share"
        accentColor="emerald"
        insightText="Click any slice or legend item to cross-filter the dashboard."
        insightHighlight={`${deptDonutData.length} active zones`}
      >
        {(isExpanded) => (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-4 h-full">
            <div
              className={
                isExpanded
                  ? 'flex-1 min-h-[420px] grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch h-full'
                  : 'grid grid-cols-3 gap-2 items-center h-48'
              }
            >
              <div
                className={cx(
                  'h-full flex flex-col items-center justify-between',
                  isExpanded && 'p-4 rounded-lg border border-line bg-canvas'
                )}
              >
                <span className="text-xs font-semibold text-ink">1. By zone</span>
                <div className={cx('flex-1 w-full', isExpanded ? 'min-h-[300px]' : 'min-h-[140px]')}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deptDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={isExpanded ? ({ name, value, pct }: any) => `${name}: ${value} (${pct}%)` : false}
                        labelLine={isExpanded}
                        onClick={(d) => d?.name && setSelectedDept((prev) => (prev === d.name ? 'ALL' : d.name))}
                        className="cursor-pointer"
                      >
                        {deptDonutData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedDept !== 'ALL' && selectedDept !== entry.name ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} Kaizens`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div
                className={cx(
                  'h-full flex flex-col items-center justify-between',
                  isExpanded && 'p-4 rounded-lg border border-line bg-canvas'
                )}
              >
                <span className="text-xs font-semibold text-brand-ink">2. By PQCDSM</span>
                <div className={cx('flex-1 w-full', isExpanded ? 'min-h-[300px]' : 'min-h-[140px]')}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pqcdsmDonutData}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={isExpanded ? ({ label, value }: any) => `${label}: ${value}` : false}
                        labelLine={isExpanded}
                        onClick={(d: any) => d?.key && setSelectedPillar((prev) => (prev === d.key ? 'ALL' : d.key))}
                        className="cursor-pointer"
                      >
                        {pqcdsmDonutData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={entry.color}
                            opacity={selectedPillar !== 'ALL' && selectedPillar !== entry.key ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} sheets`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div
                className={cx(
                  'h-full flex flex-col items-center justify-between',
                  isExpanded && 'p-4 rounded-lg border border-line bg-canvas'
                )}
              >
                <span className="text-xs font-semibold text-ok-ink">3. By status</span>
                <div className={cx('flex-1 w-full', isExpanded ? 'min-h-[300px]' : 'min-h-[140px]')}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={isExpanded ? ({ name, value }: any) => `${name}: ${value}` : false}
                        labelLine={isExpanded}
                        onClick={(d) => {
                          if (!d?.name) return;
                          const target = d.name === 'Implemented' ? 'Implemented' : 'Pending';
                          setSelectedStatus((prev) => (prev === target ? 'ALL' : target));
                        }}
                        className="cursor-pointer"
                      >
                        {statusDonutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} sheets`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 border-t border-line shrink-0">
              {deptDonutData.map((d) => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setSelectedDept((prev) => (prev === d.name ? 'ALL' : d.name))}
                  className={cx(
                    'px-2 py-1 rounded-sm border text-xs flex items-center justify-between cursor-pointer transition-colors',
                    selectedDept === d.name
                      ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
                      : 'bg-canvas text-ink border-line hover:bg-sunken'
                  )}
                >
                  <span className="flex items-center gap-1.5 truncate font-medium">
                    <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                    <span>{d.name}</span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {d.value} ({d.pct}%)
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </PowerBiVisualCard>
    </div>
  );
}
