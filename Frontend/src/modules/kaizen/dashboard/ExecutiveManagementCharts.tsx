import { Building2, Calendar, Filter, Layers, RefreshCw } from 'lucide-react';
import {
  ExecutiveTypeSplit,
  ExecutiveStatusSummary,
  MonthlyTrendPoint,
  ExecutiveDeptVolume,
  ExecutiveDeptSavings,
} from '../../../types';
import { Point2D } from '../../../lib/charts/chartPrimitives';
import { AnalyticsSkeleton, LastUpdatedBadge } from './AnalyticsStates';
import { Badge, Button, Card, Field, Select } from '../../../ui';

interface ExecutiveManagementChartsProps {
  isLoading: boolean;
  hasData: boolean;
  isFetching: boolean;
  generatedAt?: string;
  onRefetch: () => void;
  total: number;
  selectedYear: number | string;
  setSelectedYear: (v: number | string) => void;
  selectedMonth: string;
  setSelectedMonth: (v: string) => void;
  selectedType: 'ALL' | 'Idea' | 'Kaizen';
  setSelectedType: (v: 'ALL' | 'Idea' | 'Kaizen') => void;
  selectedStatus: 'ALL' | 'Closed' | 'Open' | 'Reject';
  setSelectedStatus: (v: 'ALL' | 'Closed' | 'Open' | 'Reject') => void;
  selectedDept: string;
  setSelectedDept: (v: string) => void;
  options: { years: number[]; departments: { code: string; name: string; color: string }[] };
  typeSplit: ExecutiveTypeSplit[];
  typeDonutArcs: any[];
  statusMax: number;
  statusBars: (ExecutiveStatusSummary & { height: number; y: number })[];
  monthTrend: MonthlyTrendPoint[];
  monthPoints: Point2D[];
  maxMonthVal: number;
  monthLinePath: string;
  deptVolume: ExecutiveDeptVolume[];
  deptVolumeArcs: any[];
  deptSavings: ExecutiveDeptSavings[];
  deptSavingsArcs: any[];
}

const SERIES_COLORS = [
  'var(--color-brand)',
  'var(--color-ok)',
  'var(--color-warn)',
  'var(--color-ink-muted)',
];

export function ExecutiveManagementCharts(props: ExecutiveManagementChartsProps) {
  const {
    isLoading,
    hasData,
    isFetching,
    generatedAt,
    onRefetch,
    total,
    selectedYear,
    setSelectedYear,
    selectedMonth,
    setSelectedMonth,
    selectedType,
    setSelectedType,
    selectedStatus,
    setSelectedStatus,
    selectedDept,
    setSelectedDept,
    options,
    typeSplit,
    typeDonutArcs,
    statusBars,
    monthTrend,
    monthPoints,
    monthLinePath,
    deptVolume,
    deptVolumeArcs,
    deptSavings,
    deptSavingsArcs,
  } = props;

  return (
    <Card className="space-y-6">
      <div className="space-y-4 border-b border-line pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="info">Executive analytics board</Badge>
            <h2 className="text-base font-semibold text-ink">Idea and Kaizen management dashboard</h2>
          </div>
          <div className="flex items-center gap-2">
            <LastUpdatedBadge generatedAt={generatedAt} isFetching={isFetching} />
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={onRefetch} loading={isFetching}>
              Refresh
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-canvas p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          <Field label="Year">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-ink-muted shrink-0" />
              <Select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)}>
                {options.years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Month">
            <Select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
              <option value="ALL">All months ({selectedYear})</option>
              {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-ink-muted" />
              <span>Type</span>
            </span>
            <div className="flex items-center gap-1 rounded-md border border-control bg-surface p-0.5 h-[var(--control-h)]">
              {(['ALL', 'Idea', 'Kaizen'] as const).map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant={selectedType === t ? 'primary' : 'ghost'}
                  className="flex-1"
                  onClick={() => setSelectedType(t)}
                >
                  {t === 'ALL' ? 'All' : t}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-ink-muted" />
              <span>Status</span>
            </span>
            <div className="flex items-center gap-1 rounded-md border border-control bg-surface p-0.5 h-[var(--control-h)]">
              {(['ALL', 'Closed', 'Open', 'Reject'] as const).map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={selectedStatus === s ? 'primary' : 'ghost'}
                  className="flex-1"
                  onClick={() => setSelectedStatus(s)}
                >
                  {s === 'ALL' ? 'All' : s}
                </Button>
              ))}
            </div>
          </div>

          <Field label="Department">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-ink-muted shrink-0" />
              <Select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                <option value="ALL">All departments</option>
                {options.departments.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
          </Field>
        </div>
      </div>

      {isLoading && !hasData ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <AnalyticsSkeleton height="h-56" />
          <AnalyticsSkeleton height="h-56" />
          <AnalyticsSkeleton height="h-56" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 rounded-lg border border-line bg-canvas p-4 space-y-3">
              <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">Type split</h3>
              <div className="flex flex-col items-center justify-center gap-4 pt-1">
                <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {typeDonutArcs[0] && (
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke="var(--color-brand)"
                        strokeWidth="18"
                        strokeDasharray={`${typeDonutArcs[0].len} ${typeDonutArcs[0].gap}`}
                        strokeDashoffset={typeDonutArcs[0].offset}
                      />
                    )}
                    {typeDonutArcs[1] && (
                      <circle
                        cx="50"
                        cy="50"
                        r="38"
                        fill="none"
                        stroke="var(--color-warn)"
                        strokeWidth="18"
                        strokeDasharray={`${typeDonutArcs[1].len} ${typeDonutArcs[1].gap}`}
                        strokeDashoffset={typeDonutArcs[1].offset}
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-semibold text-ink tabular-nums">{total}</span>
                    <span className="text-xs text-ink-muted">Submissions</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  {typeSplit.map((t, idx) => (
                    <div key={t.key} className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: idx === 0 ? 'var(--color-brand)' : 'var(--color-warn)' }}
                      />
                      <span className="font-medium text-ink tabular-nums">
                        {t.key}: {t.count} ({t.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 rounded-lg border border-line bg-canvas p-4 space-y-3">
              <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">Status summary</h3>
              <div className="relative w-full h-48 flex items-end justify-around pt-4">
                <svg viewBox="0 0 200 160" className="w-full h-full">
                  {statusBars.map((b, idx) => {
                    const x = 20 + idx * 62;
                    const color =
                      b.key === 'Closed'
                        ? 'var(--color-ok)'
                        : b.key === 'Open'
                          ? 'var(--color-warn)'
                          : 'var(--color-danger)';
                    return (
                      <g key={b.key}>
                        <rect x={x} y={b.y} width="36" height={b.height} fill={color} rx="3" />
                        <text
                          x={x + 18}
                          y={Math.max(b.y - 5, 14)}
                          fill="var(--color-ink)"
                          fontSize="12"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {b.count}
                        </text>
                        <text x={x + 18} y="150" fill="var(--color-ink-muted)" fontSize="11" textAnchor="middle">
                          {b.key}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg border border-line bg-canvas p-4 space-y-3">
              <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
                Month-on-month volume ({selectedYear})
              </h3>
              <div className="relative w-full h-48">
                <svg viewBox="0 0 450 160" className="w-full h-full">
                  {monthPoints.length > 1 && (
                    <path d={monthLinePath} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" />
                  )}
                  {monthTrend.map((d, i) => {
                    const pt = monthPoints[i];
                    if (!pt) return null;
                    return (
                      <g key={d.month}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill="var(--color-brand)"
                          stroke="var(--color-surface)"
                          strokeWidth="1.5"
                        />
                        {d.count > 0 && (
                          <text
                            x={pt.x}
                            y={pt.y - 8}
                            fill="var(--color-ink)"
                            fontSize="11"
                            fontWeight="600"
                            textAnchor="middle"
                          >
                            {d.count}
                          </text>
                        )}
                        <text x={pt.x} y="150" fill="var(--color-ink-muted)" fontSize="10" textAnchor="middle">
                          {d.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-line bg-canvas p-4 space-y-4">
              <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
                Minifactory volume breakdown
              </h3>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="w-40 h-40 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {deptVolume.map((d, idx) => {
                      const arc = deptVolumeArcs[idx];
                      if (!arc || arc.len === 0) return null;
                      return (
                        <circle
                          key={d.code}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                          strokeWidth="18"
                          strokeDasharray={`${arc.len} ${arc.gap}`}
                          strokeDashoffset={arc.offset}
                        />
                      );
                    })}
                    <text
                      x="50"
                      y="52"
                      fill="var(--color-ink)"
                      fontSize="12"
                      fontWeight="600"
                      textAnchor="middle"
                      className="rotate-90 origin-center"
                    >
                      Units
                    </text>
                  </svg>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs flex-1">
                  {deptVolume.map((d, idx) => (
                    <div key={d.code} className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                      />
                      <span className="text-ink truncate tabular-nums">
                        {d.name}: {d.count} ({Math.round(d.pct)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-canvas p-4 space-y-4">
              <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
                Cost saving and avoidance share (INR)
              </h3>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="w-40 h-40 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    {deptSavings.map((d, idx) => {
                      const arc = deptSavingsArcs[idx];
                      if (!arc || arc.len === 0) return null;
                      return (
                        <circle
                          key={d.code}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                          strokeWidth="18"
                          strokeDasharray={`${arc.len} ${arc.gap}`}
                          strokeDashoffset={arc.offset}
                        />
                      );
                    })}
                    <text
                      x="50"
                      y="52"
                      fill="var(--color-ink)"
                      fontSize="12"
                      fontWeight="600"
                      textAnchor="middle"
                      className="rotate-90 origin-center"
                    >
                      Share
                    </text>
                  </svg>
                </div>
                <div className="space-y-1.5 text-xs flex-1">
                  {deptSavings.slice(0, 4).map((d, idx) => (
                    <div key={d.code} className="flex items-center justify-between text-ink border-b border-line pb-1 gap-2">
                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                        />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="font-semibold text-ok-ink tabular-nums shrink-0">
                        ₹{Math.round(d.savings).toLocaleString('en-IN')} ({Math.round(d.pct)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
