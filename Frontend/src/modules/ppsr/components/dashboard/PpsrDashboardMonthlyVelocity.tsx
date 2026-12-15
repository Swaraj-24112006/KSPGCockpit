import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  LabelList
} from 'recharts';
import { Calendar } from 'lucide-react';
import { Badge, Button, EmptyState, Select } from '../../../../ui';
import { PpsrChartCard } from './PpsrChartCard';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardMonthlyVelocityProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardMonthlyVelocity: React.FC<PpsrDashboardMonthlyVelocityProps> = ({ data, analytics }) => {
  const { selectedYear, setSelectedYear, setSelectedVelocityYear } = data;
  const { monthlyOpenCloseStats, isPre2026YearSelected } = analytics;

  return (
    <PpsrChartCard
      title={`3. Monthly PPSR opened vs closed (${monthlyOpenCloseStats.activeYear})`}
      badge="Opened vs closed"
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-line bg-sunken/50 text-xs font-medium text-ink">
            <Calendar className="w-3.5 h-3.5 text-brand shrink-0" strokeWidth={1.75} />
            <span>This month ({monthlyOpenCloseStats.thisMonthLabel}):</span>
            <Badge tone="info">{monthlyOpenCloseStats.thisMonthOpened} opened</Badge>
            <Badge tone="ok">{monthlyOpenCloseStats.thisMonthClosed} closed</Badge>
          </div>
          {selectedYear === 'ALL' && monthlyOpenCloseStats.availableYears.length > 0 && (
            <div className="w-32">
              <Select
                aria-label="Select year for Monthly Opened vs Closed chart"
                value={monthlyOpenCloseStats.activeYear}
                onChange={(e) => setSelectedVelocityYear(Number(e.target.value))}
              >
                {monthlyOpenCloseStats.availableYears.map(yr => (
                  <option key={yr} value={yr}>
                    {yr} monthly
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      }
      insightText={`This month (${monthlyOpenCloseStats.thisMonthLabel}): ${monthlyOpenCloseStats.thisMonthOpened} PPSR(s) opened and ${monthlyOpenCloseStats.thisMonthClosed} closed by Steering Committee. Full-year ${monthlyOpenCloseStats.activeYear}: ${monthlyOpenCloseStats.yearTotalOpened} opened, ${monthlyOpenCloseStats.yearTotalClosed} closed.`}
      insightHighlight={`This month: ${monthlyOpenCloseStats.thisMonthOpened} open · ${monthlyOpenCloseStats.thisMonthClosed} closed`}
    >
      {(isExpanded) => isPre2026YearSelected ? (
        <div className={`${isExpanded ? 'h-96' : 'h-60'} flex items-center justify-center`}>
          <EmptyState
            title={`Pre-2026 baseline (${selectedYear}) has yearly totals only`}
            body="Monthly submission opening and committee closing date logs begin with live 2026+ PPSR records."
            action={
              <Button size="sm" variant="primary" onClick={() => setSelectedYear('ALL')}>
                View live {monthlyOpenCloseStats.thisMonthLabel} chart
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-brand inline-block" />
                <span>Opened (submit date): {monthlyOpenCloseStats.yearTotalOpened}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-ok inline-block" />
                <span>Closed (committee approval): {monthlyOpenCloseStats.yearTotalClosed}</span>
              </span>
            </div>
            {monthlyOpenCloseStats.currentMonthAxisLabel && (
              <Badge tone="warn">Current month: {monthlyOpenCloseStats.thisMonthLabel}</Badge>
            )}
          </div>

          <div className={isExpanded ? 'flex-1 min-h-[500px] h-full w-full' : 'h-64 w-full'}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={monthlyOpenCloseStats.monthlySeries}
                margin={{
                  top: isExpanded ? 30 : 22,
                  right: isExpanded ? 24 : 16,
                  left: isExpanded ? 4 : -10,
                  bottom: isExpanded ? 20 : 5
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                <XAxis
                  dataKey="monthAxisLabel"
                  tick={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-ink)' }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-surface text-ink p-3 rounded-lg border border-line shadow-overlay text-xs space-y-1.5">
                        <div className="font-semibold border-b border-line pb-1 flex items-center justify-between gap-3">
                          <span>{d.monthFull}</span>
                          {d.isCurrentMonth && <Badge tone="warn">This month</Badge>}
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">PPSRs opened:</span>
                          <span className="font-semibold text-brand-ink tabular-nums">{d.openedCount}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-ink-muted">PPSRs closed:</span>
                          <span className="font-semibold text-ok-ink tabular-nums">{d.closedCount}</span>
                        </div>
                        <div className="flex justify-between gap-4 pt-1 border-t border-line">
                          <span className="text-ink-muted">Net open change:</span>
                          <span className={`font-semibold tabular-nums ${d.netFlow > 0 ? 'text-warn-ink' : 'text-ok-ink'}`}>
                            {d.netFlow > 0 ? `+${d.netFlow}` : d.netFlow}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                {monthlyOpenCloseStats.currentMonthAxisLabel && (
                  <ReferenceLine
                    x={monthlyOpenCloseStats.currentMonthAxisLabel}
                    stroke="var(--color-warn)"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                )}
                <Bar
                  dataKey="openedCount"
                  name="PPSRs opened"
                  maxBarSize={isExpanded ? 42 : 24}
                  radius={[4, 4, 0, 0]}
                >
                  {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                    <Cell
                      key={`open-${entry.monthShort}`}
                      fill={entry.isCurrentMonth ? 'var(--color-brand-strong)' : 'var(--color-brand)'}
                    />
                  ))}
                  <LabelList
                    dataKey="openedCount"
                    formatter={(v: any) => (Number(v) > 0 ? v : '')}
                    position="top"
                    style={{
                      fill: 'var(--color-brand-ink)',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  />
                </Bar>
                <Bar
                  dataKey="closedCount"
                  name="PPSRs closed"
                  maxBarSize={isExpanded ? 42 : 24}
                  radius={[4, 4, 0, 0]}
                >
                  {monthlyOpenCloseStats.monthlySeries.map((entry) => (
                    <Cell
                      key={`close-${entry.monthShort}`}
                      fill="var(--color-ok)"
                    />
                  ))}
                  <LabelList
                    dataKey="closedCount"
                    formatter={(v: any) => (Number(v) > 0 ? v : '')}
                    position="top"
                    style={{
                      fill: 'var(--color-ok-ink)',
                      fontSize: 12,
                      fontWeight: 600
                    }}
                  />
                </Bar>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </PpsrChartCard>
  );
};
