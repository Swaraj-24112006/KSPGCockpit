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
  ReferenceLine,
  LabelList
} from 'recharts';
import { Badge, Button } from '../../../../ui';
import { PpsrChartCard } from './PpsrChartCard';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardYoYChartsProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardYoYCharts: React.FC<PpsrDashboardYoYChartsProps> = ({ data, analytics }) => {
  const { selectedYear, setSelectedYear, setShowTemplateModal } = data;
  const { live2026Stats, combinedYearlySeries } = analytics;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <PpsrChartCard
        className="lg:col-span-6"
        title="1. Year-on-year 8D PPSRs closed"
        badge="Historical + live YoY"
        headerRight={
          <Button size="sm" variant="secondary" onClick={() => setShowTemplateModal(true)}>
            Edit pre-2026 data
          </Button>
        }
        insightText={`2021–2025 bars reflect historical baseline; 2026+ updates live (${live2026Stats.closedCount} closed of ${live2026Stats.totalLogged} logged).`}
        insightHighlight={`${live2026Stats.closedCount} closed in 2026`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={combinedYearlySeries}
                margin={{
                  top: isExpanded ? 32 : 22,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -10,
                  bottom: isExpanded ? 20 : 5
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis
                  dataKey="rawYear"
                  tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
                />
                <YAxis
                  yAxisId="left"
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `₹${v}L`}
                  tick={{ fontSize: 12, fill: 'var(--color-warn)' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-overlay text-xs space-y-1">
                        <div className="font-semibold border-b border-line pb-1 flex items-center justify-between gap-3">
                          <span>Year {d.year}</span>
                          <Badge tone={d.isLive ? 'ok' : 'neutral'}>
                            {d.isLive ? 'Live DB' : 'Static pre-2026'}
                          </Badge>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">Closed 8D reports:</span>
                          <span className="font-semibold tabular-nums">{d.closedCount}</span>
                        </div>
                        {d.isLive && (
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Total 8Ds logged:</span>
                            <span className="font-semibold text-brand-ink tabular-nums">{d.totalLogged}</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">YoY change:</span>
                          <span className="font-semibold text-ok-ink tabular-nums">{d.yoyGrowth}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">Annualized saved:</span>
                          <span className="font-semibold text-warn-ink tabular-nums">₹{d.costSavedLakh} Lakh</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="closedCount"
                  name="Closed 8D reports"
                  maxBarSize={isExpanded ? 110 : 54}
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                >
                  {combinedYearlySeries.map((entry) => (
                    <Cell
                      key={entry.rawYear}
                      fill={
                        selectedYear !== 'ALL' && selectedYear !== entry.rawYear
                          ? 'var(--color-line)'
                          : entry.isLive
                          ? 'var(--color-ok)'
                          : 'var(--color-brand)'
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="closedCount"
                    position="top"
                    style={{
                      fill: 'var(--color-ink)',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  />
                </Bar>
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="costSavedLakh"
                  name="Annual savings (₹ Lakh)"
                  stroke="var(--color-warn)"
                  strokeWidth={isExpanded ? 3 : 2}
                  dot={{ r: isExpanded ? 5 : 4, fill: 'var(--color-warn)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PpsrChartCard>

      <PpsrChartCard
        className="lg:col-span-6"
        title="2. Year-on-year residual defect rejection % benchmark"
        badge="Defect elimination"
        insightText={
          live2026Stats.avgResidualDefectPct !== null
            ? `2026 live audited residual defect average is ${live2026Stats.avgResidualDefectPct}% across ${live2026Stats.auditedDefectCount} audited 8D(s) vs 0.50% target.`
            : 'Awaiting post-countermeasure defect % audits in 2026 PPSR reports.'
        }
        insightHighlight="Target ≤ 0.50% rej"
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={combinedYearlySeries}
                margin={{
                  top: isExpanded ? 32 : 22,
                  right: isExpanded ? 28 : 16,
                  left: isExpanded ? 4 : -10,
                  bottom: isExpanded ? 20 : 5
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis
                  dataKey="rawYear"
                  tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
                />
                <YAxis
                  domain={[0, 'auto']}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    val !== null && val !== undefined ? `${val}%` : 'Pending audit',
                    name
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    color: 'var(--color-ink)',
                    borderRadius: '6px',
                    border: '1px solid var(--color-line)',
                    fontSize: '12px'
                  }}
                />
                <ReferenceLine
                  y={0.5}
                  stroke="var(--color-warn)"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  label={{
                    value: 'Target: ≤ 0.50%',
                    position: 'insideTopRight',
                    fill: 'var(--color-warn)',
                    fontSize: 12,
                    fontWeight: 600
                  }}
                />
                <Bar
                  dataKey="avgResidualDefectPct"
                  name="Residual rejection %"
                  maxBarSize={isExpanded ? 110 : 54}
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(d) => setSelectedYear(prev => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                >
                  {combinedYearlySeries.map((entry) => (
                    <Cell
                      key={entry.rawYear}
                      fill={entry.isLive ? 'var(--color-ok)' : 'var(--color-brand)'}
                    />
                  ))}
                  <LabelList
                    dataKey="avgResidualDefectPct"
                    formatter={(v: any) => (v !== null && v !== undefined ? `${v}%` : '')}
                    position="top"
                    style={{
                      fill: 'var(--color-ink)',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  />
                </Bar>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </PpsrChartCard>
    </div>
  );
};
