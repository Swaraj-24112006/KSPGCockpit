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
import { EmptyState } from '../../../../ui';
import { cx } from '../../../../lib/cx';
import { PpsrChartCard, PPSR_CHART_TOKENS } from './PpsrChartCard';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardDrillAndDonutsProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardDrillAndDonuts: React.FC<PpsrDashboardDrillAndDonutsProps> = ({ data, analytics }) => {
  const {
    selectedPlant,
    setSelectedPlant,
    selectedStatus,
    setSelectedStatus,
    selected6MPillar,
    setSelected6MPillar,
    drillLevel,
    setDrillLevel,
    drillModeActive,
    setDrillModeActive,
    drillPlant,
    drillStation,
    drillComponent
  } = data;

  const {
    filteredReports,
    drillChartData,
    handleDrillBarClick,
    handleDrillUp,
    handleDrillToLevel,
    drillBreadcrumbs,
    plantDonutData,
    sixMDonutData,
    statusDonutData
  } = analytics;

  const legendBtnClass = (active: boolean, expanded: boolean) =>
    cx(
      expanded ? 'px-3 py-2 rounded-md' : 'px-2 py-1 rounded-sm',
      'border flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer',
      active
        ? 'bg-brand-tint text-brand-ink border-brand font-semibold'
        : 'bg-surface text-ink border-line hover:bg-sunken font-medium'
    );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PpsrChartCard
        className="lg:col-span-7"
        title={`4. Hierarchical drill-down (${
          drillLevel === 0 ? 'By manufacturing plant' :
          drillLevel === 1 ? `Lines / stations in ${drillPlant}` :
          drillLevel === 2 ? `Components at ${drillStation}` :
          `Project leaders on ${drillComponent}`
        })`}
        badge={`Level ${drillLevel + 1}/4`}
        drillLevel={drillLevel}
        maxDrillLevel={3}
        drillBreadcrumbs={drillBreadcrumbs}
        onDrillUp={handleDrillUp}
        onDrillToLevel={handleDrillToLevel}
        onExpandNextLevel={() => setDrillLevel(prev => Math.min(3, prev + 1))}
        drillModeActive={drillModeActive}
        onToggleDrillMode={() => setDrillModeActive(prev => !prev)}
        insightText={
          drillChartData[0]
            ? `Leading segment "${drillChartData[0].name}" accounts for ${drillChartData[0].total} 8D reports (₹${drillChartData[0].savingsLakh}L annualized savings).`
            : 'No live 8D records match active filters — reset filters to restore full hierarchy.'
        }
        insightHighlight={`${filteredReports.length} matching 8Ds`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
            {drillChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <EmptyState title="No 8D reports at this level" body="Reset active filters to inspect other plants or lines." />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={drillChartData}
                  margin={{
                    top: isExpanded ? 32 : 20,
                    right: isExpanded ? 28 : 16,
                    left: isExpanded ? 4 : -12,
                    bottom: isExpanded ? 36 : 20
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
                    interval={0}
                    angle={drillChartData.length > 3 ? -15 : 0}
                    textAnchor={drillChartData.length > 3 ? 'end' : 'middle'}
                    height={isExpanded ? 64 : 48}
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
                            <span className="text-ink-muted">Total 8D reports:</span>
                            <span className="font-semibold tabular-nums">{d.total}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Closed 8Ds:</span>
                            <span className="font-semibold text-ok-ink tabular-nums">{d.closed}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Annualized saved:</span>
                            <span className="font-semibold text-warn-ink tabular-nums">₹{d.savingsLakh}L</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine yAxisId="right" y={80} stroke="var(--color-warn)" strokeDasharray="4 4" />
                  <Bar
                    yAxisId="left"
                    dataKey="total"
                    name="Total 8D reports"
                    maxBarSize={isExpanded ? 100 : 54}
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(d) => handleDrillBarClick(d)}
                  >
                    {drillChartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={PPSR_CHART_TOKENS[index % PPSR_CHART_TOKENS.length]}
                      />
                    ))}
                    <LabelList
                      dataKey="total"
                      position="top"
                      style={{ fill: 'var(--color-ink)', fontSize: 12, fontWeight: 600 }}
                    />
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativePct"
                    name="Cumulative Pareto %"
                    stroke="var(--color-warn)"
                    strokeWidth={isExpanded ? 3 : 2}
                    dot={{ r: isExpanded ? 5 : 4, fill: 'var(--color-warn)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </PpsrChartCard>

      <PpsrChartCard
        className="lg:col-span-5"
        title="5. Share by plant, 6M cause & status"
        badge="Cross-filter"
        insightText="6M distribution reflects verified causes across Machine, Method, Material, Man, Milieu & Measure."
        insightHighlight={`${plantDonutData.length} active plants`}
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
              <div className={cx('h-full flex flex-col items-center justify-between', isExpanded && 'p-4 rounded-lg border border-line bg-sunken/40')}>
                <span className="text-xs font-semibold text-ink">By plant</span>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={plantDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={isExpanded ? ({ name, value, pct }: any) => `${name}: ${value} (${pct}%)` : false}
                        labelLine={isExpanded}
                        onClick={(d) => d?.name && setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                        className="cursor-pointer"
                      >
                        {plantDonutData.map(entry => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedPlant !== 'ALL' && selectedPlant !== entry.name ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} 8D reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-line">
                    {plantDonutData.map(d => (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                        className={legendBtnClass(selectedPlant === d.name, true)}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                          <span>{d.name}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{d.value} ({d.pct}%)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={cx('h-full flex flex-col items-center justify-between', isExpanded && 'p-4 rounded-lg border border-line bg-sunken/40')}>
                <span className="text-xs font-semibold text-ink">By 6M cause</span>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sixMDonutData}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={isExpanded ? ({ key, value }: any) => (value > 0 ? `${key}: ${value}` : '') : false}
                        labelLine={isExpanded}
                        onClick={(d: any) => d?.key && setSelected6MPillar(prev => (prev === d.key ? 'ALL' : d.key))}
                        className="cursor-pointer"
                      >
                        {sixMDonutData.map(entry => (
                          <Cell
                            key={entry.key}
                            fill={entry.color}
                            opacity={selected6MPillar !== 'ALL' && selected6MPillar !== entry.key ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-line">
                    {sixMDonutData.map(pil => (
                      <button
                        key={pil.key}
                        type="button"
                        onClick={() => setSelected6MPillar(prev => (prev === pil.key ? 'ALL' : pil.key))}
                        className={legendBtnClass(selected6MPillar === pil.key, true)}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: pil.color }} />
                          <span>{pil.key}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{pil.value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={cx('h-full flex flex-col items-center justify-between', isExpanded && 'p-4 rounded-lg border border-line bg-sunken/40')}>
                <span className="text-xs font-semibold text-ink">By 8D status</span>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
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
                        onClick={(d: any) => {
                          const target = d?.statusKey;
                          if (!target) return;
                          setSelectedStatus(prev => (prev === target ? 'ALL' : target));
                        }}
                        className="cursor-pointer"
                      >
                        {statusDonutData.map(entry => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedStatus !== 'ALL' && selectedStatus !== entry.statusKey ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-line">
                    {statusDonutData.map(st => (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => setSelectedStatus(prev => (prev === st.statusKey ? 'ALL' : st.statusKey))}
                        className={legendBtnClass(selectedStatus === st.statusKey, true)}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: st.color }} />
                          <span>{st.name}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{st.value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className={cx('grid grid-cols-2 sm:grid-cols-3 border-t border-line shrink-0', isExpanded ? 'gap-2.5 pt-3' : 'gap-1.5 pt-2')}>
              {plantDonutData.map(d => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                  className={legendBtnClass(selectedPlant === d.name, isExpanded)}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span className={cx(isExpanded ? 'w-3 h-3' : 'w-2 h-2', 'rounded-sm shrink-0')} style={{ backgroundColor: d.color }} />
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="font-semibold shrink-0 tabular-nums">{d.value} ({d.pct}%)</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </PpsrChartCard>
    </div>
  );
};
