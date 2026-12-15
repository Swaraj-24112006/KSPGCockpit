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
  ReferenceLine,
  LabelList,
} from 'recharts';
import { formatIndianRupeesCompact } from '../../../utils';
import { Badge, Button, Stat } from '../../../ui';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';

interface DashboardKpiAndYoyRowProps {
  darkTheme: boolean;
  totalCount: number;
  implementedCount: number;
  implRatePct: number;
  totalSavings: number;
  avgSavingsPerSheet: number;
  live2026Stats: any;
  pendingCount: number;
  fiveMCompliancePct: number;
  fiveMClosedCount: number;
  combinedYearlySeries: any[];
  selectedYear: string;
  setSelectedYear: Dispatch<SetStateAction<string>>;
  setShowTemplateModal: (v: boolean) => void;
}

export function DashboardKpiAndYoyRow(props: DashboardKpiAndYoyRowProps) {
  const {
    darkTheme,
    totalCount,
    implementedCount,
    implRatePct,
    totalSavings,
    avgSavingsPerSheet,
    live2026Stats,
    pendingCount,
    fiveMCompliancePct,
    fiveMClosedCount,
    combinedYearlySeries,
    selectedYear,
    setSelectedYear,
    setShowTemplateModal,
  } = props;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Stat label="Live 2026 Kaizens" value={totalCount} hint="Total active logs" />
        <Stat label="Implemented" value={implementedCount} tone="ok" hint={`${implRatePct}% rate`} />
        <Stat
          label="Verified savings"
          value={formatIndianRupeesCompact(totalSavings)}
          tone="ok"
          hint={`Avg ${formatIndianRupeesCompact(avgSavingsPerSheet)}`}
        />
        <Stat label="Kaizen / employee" value={live2026Stats.perEmployee} hint="Target 1.50" />
        <Stat
          label="Pending CFT review"
          value={pendingCount}
          tone={pendingCount > 0 ? 'warn' : 'ok'}
          hint={`${100 - implRatePct}% queue share`}
        />
        <Stat
          label="5M & PFMEA audit"
          value={`${fiveMCompliancePct}%`}
          tone={fiveMCompliancePct >= 80 ? 'ok' : 'neutral'}
          hint={`${fiveMClosedCount}/${totalCount} closed`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="1. Year-on-year Kaizens implemented"
          badge="Historical + live"
          accentColor="indigo"
          headerRight={
            <Button variant="secondary" size="sm" onClick={() => setShowTemplateModal(true)}>
              Edit pre-2026 data
            </Button>
          }
          insightText="2021–2025 bars show static baseline; 2026 YTD updates live as sheets are logged."
          insightHighlight={`${combinedYearlySeries[combinedYearlySeries.length - 1]?.implemented || 0} in 2026`}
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
                    bottom: isExpanded ? 20 : 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                  <XAxis
                    dataKey="rawYear"
                    tick={{ fontSize: isExpanded ? 14 : 12, fontWeight: 500, fill: 'var(--color-ink)' }}
                  />
                  <YAxis
                    yAxisId="left"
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
                              {d.isLive ? 'Live 2026+' : 'Baseline'}
                            </Badge>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Implemented</span>
                            <span className="font-semibold tabular-nums">{d.implemented}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">YoY change</span>
                            <span className="font-semibold text-ok-ink tabular-nums">{d.yoyGrowth}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Cost saved</span>
                            <span className="font-semibold text-warn-ink tabular-nums">₹{d.costSavedLakh}L</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="implemented"
                    name="Implemented Kaizens"
                    maxBarSize={isExpanded ? 110 : 54}
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(d) => setSelectedYear((prev) => (prev === d.rawYear ? 'ALL' : d.rawYear))}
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
                      dataKey="implemented"
                      position="top"
                      style={{ fill: 'var(--color-ink)', fontSize: isExpanded ? 14 : 12, fontWeight: 600 }}
                    />
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="costSavedLakh"
                    name="Savings (₹ Lakh)"
                    stroke="var(--color-warn)"
                    strokeWidth={isExpanded ? 3 : 2.5}
                    dot={{ r: isExpanded ? 5 : 4, fill: 'var(--color-warn)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </PowerBiVisualCard>

        <PowerBiVisualCard
          className="lg:col-span-6"
          darkTheme={darkTheme}
          title="2. Year-on-year Kaizen density per employee"
          badge="Density"
          accentColor="sky"
          insightText="Plant crossed the 1.50 Kaizens/Employee benchmark in 2025."
          insightHighlight="Target ≥ 1.50"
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
                    bottom: isExpanded ? 20 : 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                  <XAxis
                    dataKey="rawYear"
                    tick={{ fontSize: isExpanded ? 14 : 12, fontWeight: 500, fill: 'var(--color-ink)' }}
                  />
                  <YAxis domain={[0, 2.2]} tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }} />
                  <Tooltip
                    formatter={(val: any, name: any) => [val, name]}
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      color: 'var(--color-ink)',
                      borderRadius: '8px',
                      border: '1px solid var(--color-line)',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    y={1.5}
                    stroke="var(--color-warn)"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    label={{
                      value: 'Target: 1.50 / Emp',
                      position: 'insideTopLeft',
                      fill: 'var(--color-warn)',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  />
                  <Bar
                    dataKey="perEmployee"
                    name="Kaizens / Employee"
                    maxBarSize={isExpanded ? 110 : 54}
                    radius={[4, 4, 0, 0]}
                    cursor="pointer"
                    onClick={(d) => setSelectedYear((prev) => (prev === d.rawYear ? 'ALL' : d.rawYear))}
                  >
                    {combinedYearlySeries.map((entry) => (
                      <Cell key={entry.rawYear} fill={entry.isLive ? 'var(--color-ok)' : 'var(--color-brand)'} />
                    ))}
                    <LabelList
                      dataKey="perEmployee"
                      position="top"
                      style={{ fill: 'var(--color-ink)', fontSize: isExpanded ? 14 : 12, fontWeight: 600 }}
                    />
                  </Bar>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </PowerBiVisualCard>
      </div>
    </>
  );
}
