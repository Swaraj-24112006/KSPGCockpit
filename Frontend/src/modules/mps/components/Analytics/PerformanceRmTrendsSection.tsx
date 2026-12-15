import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { ArrowUpRight, Truck } from 'lucide-react';
import { Button, Card } from '../../../../ui';
import { computeRmTrendMetrics } from './performanceMetrics';

interface PerformanceRmTrendsSectionProps {
  rmTrendMetrics: ReturnType<typeof computeRmTrendMetrics>;
  onNavigateToRMSupply?: () => void;
}

export const PerformanceRmTrendsSection: React.FC<PerformanceRmTrendsSectionProps> = ({
  rmTrendMetrics,
  onNavigateToRMSupply
}) => {
  return (
    <Card id="section-rm-trends" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
        <div>
          <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
            <Truck className="w-4 h-4 text-warn-ink shrink-0" />
            <span>Raw material (RM) availability trends over last 4 weeks</span>
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Weekly component coverage rate across W1–W4 against safety buffer and customer BOM demand.
          </p>
        </div>
        {onNavigateToRMSupply && (
          <Button variant="ghost" size="sm" onClick={onNavigateToRMSupply}>
            <span>View full RM/PM matrix</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-sunken rounded-lg p-3 border border-line">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-ink">
              4-week material availability rate (%)
            </h4>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-ok-ink font-medium">
                <span className="w-2 h-2 rounded-full bg-ok" /> 95% target
              </span>
              <span className="flex items-center gap-1 text-warn-ink font-medium">
                <span className="w-2 h-2 rounded-full bg-warn" /> 85% warning
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={rmTrendMetrics.weekTrends}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                />
                <YAxis
                  domain={[50, 100]}
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                  tickFormatter={(val) => `${val}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-surface text-ink p-2.5 rounded-lg border border-line text-xs space-y-1">
                          <div className="font-semibold text-ink border-b border-line pb-1">
                            {data.weekLabel}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-warn-ink">Availability rate:</span>
                            <span className="tabular-nums font-semibold text-warn-ink">{data.availabilityPct}%</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ok-ink">Full coverage (safe):</span>
                            <span className="tabular-nums font-semibold text-ok-ink">{data.okCount} parts</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-warn-ink">Low buffer:</span>
                            <span className="tabular-nums font-semibold text-warn-ink">{data.warningCount} parts</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-danger-ink">Critical shortages:</span>
                            <span className="tabular-nums font-semibold text-danger-ink">{data.shortageCount} parts</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={95}
                  stroke="var(--color-ok)"
                  strokeDasharray="3 3"
                  label={{ value: '95% SLA target', fill: 'var(--color-ok-ink)', fontSize: 12, position: 'right' }}
                />
                <ReferenceLine
                  y={85}
                  stroke="var(--color-danger)"
                  strokeDasharray="3 3"
                  label={{ value: '85% threshold', fill: 'var(--color-danger-ink)', fontSize: 12, position: 'right' }}
                />
                <Area
                  type="monotone"
                  dataKey="availabilityPct"
                  name="Availability %"
                  stroke="var(--color-warn)"
                  strokeWidth={3}
                  fillOpacity={0.2}
                  fill="var(--color-warn)"
                  dot={{ r: 5, fill: 'var(--color-warn)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-sunken rounded-lg p-3 border border-line">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-ink">
              Shortage severity distribution
            </h4>
            <span className="text-xs text-ink-muted">Component count</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rmTrendMetrics.weekTrends}
                margin={{ top: 10, right: 15, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-surface text-ink p-2.5 rounded-lg border border-line text-xs space-y-1">
                          <div className="font-semibold text-ink border-b border-line pb-1">
                            {data.weekLabel}
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ok-ink">OK (sufficient):</span>
                            <span className="tabular-nums font-semibold">{data.okCount}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-warn-ink">Warning (low buffer):</span>
                            <span className="tabular-nums font-semibold">{data.warningCount}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-danger-ink">Critical shortage:</span>
                            <span className="tabular-nums font-semibold text-danger-ink">{data.shortageCount}</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="okCount" name="Adequate buffer" stackId="a" fill="var(--color-ok)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="warningCount" name="Low buffer (< safety)" stackId="a" fill="var(--color-warn)" radius={[0, 0, 0, 0]} />
                <Bar dataKey="shortageCount" name="Critical shortage (< 0)" stackId="a" fill="var(--color-danger)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
        {rmTrendMetrics.subCategoryData.map((sub) => (
          <Card key={sub.category} className="p-2.5 bg-sunken text-xs flex flex-col justify-between">
            <div>
              <div className="font-semibold text-ink line-clamp-1">{sub.category}</div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-base font-semibold tabular-nums text-ink">
                  {sub.availabilityPct}%
                </span>
                <span className={`text-xs font-semibold tabular-nums ${sub.shortage > 0 ? 'text-danger-ink' : 'text-ok-ink'}`}>
                  {sub.shortage > 0 ? `${sub.shortage} shortage` : '100% covered'}
                </span>
              </div>
            </div>
            <div className="w-full bg-surface rounded h-1.5 mt-2 overflow-hidden border border-line">
              <div
                className={`h-full rounded ${
                  sub.availabilityPct >= 95 ? 'bg-ok' : sub.availabilityPct >= 75 ? 'bg-warn' : 'bg-danger'
                }`}
                style={{ width: `${sub.availabilityPct}%` }}
              />
            </div>
          </Card>
        ))}
      </div>
    </Card>
  );
};
