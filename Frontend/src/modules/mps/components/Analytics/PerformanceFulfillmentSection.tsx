import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ArrowUpRight, Factory } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { computeFulfillmentMetrics } from './performanceMetrics';

interface PerformanceFulfillmentSectionProps {
  fulfillmentMetrics: ReturnType<typeof computeFulfillmentMetrics>;
  onNavigateToCockpit?: () => void;
}

export const PerformanceFulfillmentSection: React.FC<PerformanceFulfillmentSectionProps> = ({
  fulfillmentMetrics,
  onNavigateToCockpit
}) => {
  return (
    <Card id="section-monthly-fulfillment" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
        <div>
          <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
            <Factory className="w-4 h-4 text-brand shrink-0" />
            <span>Monthly finished goods fulfillment rates</span>
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Planned volume targets vs. SAP MB51 Movement 101 actual receipts across finished goods lines.
          </p>
        </div>
        {onNavigateToCockpit && (
          <Button variant="ghost" size="sm" onClick={onNavigateToCockpit}>
            <span>Jump to Monday cockpit</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-sunken rounded-lg p-3 border border-line">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-ink">
              FG plan target vs actual produced (units)
            </h4>
            <span className="text-xs text-ink-muted">Mvt 101 receipts</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fulfillmentMetrics.fgChartData}
                margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-line)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'var(--color-ink-muted)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                  tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-surface text-ink p-2.5 rounded-lg border border-line text-xs space-y-1">
                          <div className="font-semibold text-ink border-b border-line pb-1">
                            {data.fullName}
                          </div>
                          <div className="text-ink-muted">
                            Customer: <span className="font-medium text-ink">{data.customer}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ink-muted">Plan target:</span>
                            <span className="tabular-nums font-semibold">{data.target.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-brand-ink">Actual 101 prod:</span>
                            <span className="tabular-nums font-semibold text-brand-ink">{data.actual.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ok-ink">Fulfillment:</span>
                            <span className="tabular-nums font-semibold text-ok-ink">{data.fulfillmentRate}%</span>
                          </div>
                          <div className="flex justify-between gap-4 pt-1 border-t border-line">
                            <span className="text-warn-ink">Net gap:</span>
                            <span className={`tabular-nums font-semibold ${data.gap < 0 ? 'text-danger-ink' : 'text-ok-ink'}`}>
                              {data.gap.toLocaleString()} units
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="target" name="Monthly plan target" fill="var(--color-ink-faint)" radius={[4, 4, 0, 0]} barSize={26} />
                <Bar dataKey="actual" name="Actual production (101)" fill="var(--color-brand)" radius={[4, 4, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-sunken rounded-lg p-3 border border-line">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-ink">
              Weekly run-rate progression
            </h4>
            <span className="text-xs text-ink-muted">W1 - W4 actual vs plan</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={fulfillmentMetrics.weeklyProgressionData}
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
                  tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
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
                            <span className="text-ink-muted">Planned:</span>
                            <span className="tabular-nums font-semibold">{data.planned.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-brand-ink">Actual (101):</span>
                            <span className="tabular-nums font-semibold text-brand-ink">{data.actual.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-ok-ink">Dispatches (601):</span>
                            <span className="tabular-nums font-semibold text-ok-ink">{data.dispatch.toLocaleString()} units</span>
                          </div>
                          <div className="flex justify-between gap-4 pt-1 border-t border-line">
                            <span className="text-warn-ink">Weekly achievement:</span>
                            <span className="tabular-nums font-semibold text-warn-ink">{data.rate}%</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="planned"
                  name="Weekly plan"
                  stroke="var(--color-ink-muted)"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Weekly actual (101)"
                  stroke="var(--color-brand)"
                  strokeWidth={3}
                  dot={{ r: 5, fill: 'var(--color-brand)' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
        {fulfillmentMetrics.fgChartData.map((fg) => {
          const isAhead = fg.gap >= 0;
          const badgeTone = fg.fulfillmentRate >= 80 ? 'ok' : fg.fulfillmentRate >= 20 ? 'warn' : 'danger';
          return (
            <Card key={fg.fgCode} stripe={badgeTone} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-code text-xs text-ink-muted">{fg.fgCode}</span>
                  <h5 className="font-semibold text-xs text-ink leading-tight line-clamp-1">
                    {fg.fullName}
                  </h5>
                  <span className="text-xs text-ink-muted">{fg.customer}</span>
                </div>
                <Badge tone={badgeTone}>{fg.fulfillmentRate}%</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs mt-3 pt-2.5 border-t border-line">
                <div>
                  <div className="text-xs text-ink-muted">Target</div>
                  <div className="font-semibold tabular-nums text-ink mt-0.5">{fg.target.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-ink-muted">Actual (101)</div>
                  <div className="font-semibold tabular-nums text-brand-ink mt-0.5">{fg.actual.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-ink-muted">Gap / Shortfall</div>
                  <div className={`font-semibold tabular-nums mt-0.5 ${isAhead ? 'text-ok-ink' : 'text-danger-ink'}`}>
                    {fg.gap > 0 ? `+${fg.gap}` : fg.gap}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </Card>
  );
};
