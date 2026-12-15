import { BarChart3, RefreshCw } from 'lucide-react';
import { ExecutiveYoYPoint } from '../../../types';
import { formatIndianRupees } from '../../../utils';
import { buildLinePath, Point2D } from '../../../lib/charts/chartPrimitives';
import { AnalyticsSkeleton, AnalyticsError, AnalyticsEmpty, LastUpdatedBadge } from './AnalyticsStates';
import { Badge, Button, Card } from '../../../ui';

interface ExecutiveYoYSectionsProps {
  isLoading: boolean;
  hasData: boolean;
  error: any;
  isFetching: boolean;
  generatedAt?: string;
  onRefetch: () => void;
  yoy: ExecutiveYoYPoint[];
  yoyCountMax: number;
  yoyBarTopPoints: Point2D[];
  yoyPerEmpPoints: Point2D[];
  yoyPerEmpMax: number;
  maxSavingsVal: number;
  savingsAxisTicks: number[];
  savingsTopPoints: Point2D[];
}

export function ExecutiveYoYSections({
  isLoading,
  hasData,
  error,
  isFetching,
  generatedAt,
  onRefetch,
  yoy,
  yoyCountMax,
  yoyBarTopPoints,
  yoyPerEmpPoints,
  yoyPerEmpMax,
  maxSavingsVal,
  savingsAxisTicks,
  savingsTopPoints,
}: ExecutiveYoYSectionsProps) {
  return (
    <>
      <Card className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-brand shrink-0" strokeWidth={1.75} />
            <div>
              <h2 className="text-base font-semibold text-ink">
                Year-over-year Kaizen implementation and participation
              </h2>
              <p className="text-xs text-ink-muted">Implemented volume and Kaizens per employee</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <LastUpdatedBadge generatedAt={generatedAt} isFetching={isFetching} />
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={onRefetch} loading={isFetching} title="Refresh">
              Refresh
            </Button>
          </div>
        </div>

        {isLoading && !hasData ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnalyticsSkeleton height="h-64" />
            <AnalyticsSkeleton height="h-64" />
          </div>
        ) : error && !hasData ? (
          <AnalyticsError message={error.message} onRetry={onRefetch} />
        ) : yoy.length === 0 ? (
          <AnalyticsEmpty title="No YoY metrics" subtitle="Log Kaizen data to view yearly historical trends." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-4 rounded-lg border border-line bg-canvas space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">Implemented Kaizens</h3>
                <span className="text-xs text-ink-muted tabular-nums">Scale 0–{yoyCountMax}</span>
              </div>

              <div className="relative w-full h-64">
                <svg viewBox="0 0 500 240" className="w-full h-full">
                  <line x1="20" y1="200" x2="480" y2="200" stroke="var(--color-line)" strokeWidth="1.5" />
                  {yoy.map((d, i) => {
                    const len = yoy.length;
                    const chartW = 440;
                    const barW = Math.min(54, Math.floor(chartW / len) - 16);
                    const pt = yoyBarTopPoints[i];
                    if (!pt) return null;
                    const x = pt.x - barW / 2;
                    const barH = 200 - pt.y;

                    return (
                      <g key={d.year}>
                        <rect
                          x={x}
                          y={pt.y}
                          width={barW}
                          height={Math.max(barH, 3)}
                          fill={d.isYtd ? 'var(--color-ok)' : 'var(--color-brand)'}
                          rx="3"
                        />
                        <text
                          x={pt.x}
                          y={Math.max(pt.y - 6, 20)}
                          fill="var(--color-ink)"
                          fontSize="12"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {d.kaizens}
                        </text>
                        <text
                          x={pt.x}
                          y="222"
                          fill="var(--color-ink-muted)"
                          fontSize="12"
                          textAnchor="middle"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}

                  {yoyBarTopPoints.length > 1 && (
                    <path
                      d={buildLinePath(yoyBarTopPoints)}
                      fill="none"
                      stroke="var(--color-warn)"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-line bg-canvas space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">Kaizens per employee</h3>
                <span className="text-xs text-ok-ink tabular-nums">Max ratio {yoyPerEmpMax}</span>
              </div>

              <div className="relative w-full h-64">
                <svg viewBox="0 0 500 240" className="w-full h-full">
                  <line x1="20" y1="200" x2="480" y2="200" stroke="var(--color-line)" strokeWidth="1.5" />
                  {yoyPerEmpPoints.length > 1 && (
                    <path
                      d={buildLinePath(yoyPerEmpPoints)}
                      fill="none"
                      stroke="var(--color-ok)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  )}

                  {yoy.map((d, i) => {
                    const pt = yoyPerEmpPoints[i];
                    if (!pt) return null;
                    return (
                      <g key={d.year}>
                        <rect
                          x={pt.x - 24}
                          y={pt.y - 14}
                          width="48"
                          height="24"
                          fill="var(--color-surface)"
                          stroke="var(--color-brand)"
                          strokeWidth="1.5"
                          rx="4"
                        />
                        <text
                          x={pt.x}
                          y={pt.y + 3}
                          fill="var(--color-ink)"
                          fontSize="12"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {d.perEmployee !== null ? d.perEmployee : '—'}
                        </text>
                        <text
                          x={pt.x}
                          y="222"
                          fill="var(--color-ink-muted)"
                          fontSize="12"
                          textAnchor="middle"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Card stripe="ok" className="space-y-4">
        <div className="border-b border-line pb-3 flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base font-semibold text-ink">Financial impact: cost saved year-over-year</h2>
          <Badge tone="ok">INR closed savings</Badge>
        </div>

        <div className="rounded-lg border border-line bg-canvas p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Cost saved and avoided (INR)</h3>
            <span className="text-xs text-ink-muted tabular-nums">
              Scale 0–{formatIndianRupees(maxSavingsVal)}
            </span>
          </div>

          <div className="relative w-full h-72">
            <svg viewBox="0 0 600 280" className="w-full h-full">
              {savingsAxisTicks.map((val) => {
                const yPos = 240 - (val / maxSavingsVal) * 200;
                return (
                  <g key={val}>
                    <line x1="80" y1={yPos} x2="560" y2={yPos} stroke="var(--color-line)" strokeDasharray="3 3" />
                    <text x="70" y={yPos + 4} fill="var(--color-ink-muted)" fontSize="11" textAnchor="end">
                      {val}
                    </text>
                  </g>
                );
              })}

              <line x1="80" y1="240" x2="560" y2="240" stroke="var(--color-control)" strokeWidth="1.5" />

              {yoy.map((d, i) => {
                const pt = savingsTopPoints[i];
                if (!pt) return null;
                const barW = Math.min(58, Math.floor(440 / yoy.length) - 16);
                const x = pt.x - barW / 2;
                const barH = 240 - pt.y;

                return (
                  <g key={d.year}>
                    <rect
                      x={x}
                      y={pt.y}
                      width={barW}
                      height={Math.max(barH, 3)}
                      fill="var(--color-ok)"
                      rx="3"
                    />
                    {d.savings > 0 && (
                      <text
                        x={pt.x}
                        y={Math.max(pt.y - 8, 20)}
                        fill="var(--color-ink)"
                        fontSize="11"
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        ₹{Math.round(d.savings).toLocaleString('en-IN')}
                      </text>
                    )}
                    <text x={pt.x} y="262" fill="var(--color-ink-muted)" fontSize="12" textAnchor="middle">
                      {d.label}
                    </text>
                  </g>
                );
              })}

              {savingsTopPoints.length > 1 && (
                <path
                  d={buildLinePath(savingsTopPoints)}
                  fill="none"
                  stroke="var(--color-warn)"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
            </svg>
          </div>
        </div>
      </Card>
    </>
  );
}
