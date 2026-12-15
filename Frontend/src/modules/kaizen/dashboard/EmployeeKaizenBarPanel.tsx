import { TrendingUp } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupeesCompact } from '../../../utils';
import { Badge, Card, Spinner } from '../../../ui';

interface EmployeeKaizenBarPanelProps {
  chartData: EmployeeLeaderboardItem[];
  darkMode: boolean;
  sortBy: 'total' | 'savings' | 'approved';
  sortLabel: string;
  maxChartCount: number;
  loadingKaizenId: number | null;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

export function EmployeeKaizenBarPanel({
  chartData,
  sortBy,
  sortLabel,
  maxChartCount,
  loadingKaizenId,
  onSelectEmployeeKaizen,
}: EmployeeKaizenBarPanelProps) {
  return (
    <Card className="lg:col-span-5 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
          <div>
            <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-brand" strokeWidth={1.75} />
              <span>Contribution volume</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">Top 8 contributors ranked by {sortLabel}</p>
          </div>
          <Badge tone="neutral">Top 8</Badge>
        </div>

        <div className="space-y-3">
          {chartData.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-muted">
              No employee Kaizens recorded for the current filter.
            </div>
          ) : (
            chartData.map((emp) => {
              const metricVal =
                sortBy === 'savings' ? emp.savings : sortBy === 'approved' ? emp.approved : emp.total;
              const widthPct = Math.max((metricVal / maxChartCount) * 100, 4);
              const isLoading = loadingKaizenId === emp.latestKaizenId;

              return (
                <button
                  key={emp.name}
                  type="button"
                  onClick={() => onSelectEmployeeKaizen(emp)}
                  className="w-full text-left space-y-1.5 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink flex items-center gap-1.5 truncate max-w-[190px] group-hover:text-brand-ink">
                      <span className="text-ink-muted tabular-nums">#{emp.rank}</span>
                      <span className="truncate">{emp.name}</span>
                      {isLoading && <Spinner size="sm" />}
                    </span>
                    <span className="text-xs text-ink-muted shrink-0 tabular-nums">
                      {sortBy === 'savings'
                        ? `${formatIndianRupeesCompact(emp.savings)} (${emp.total} sheets)`
                        : `${emp.approved} approved / ${emp.total} total`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-sm overflow-hidden bg-sunken">
                    <div className="h-full bg-brand rounded-sm" style={{ width: `${widthPct}%` }} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-ink-muted tabular-nums">
        <span>Bar scale by active sort</span>
        <span className="font-medium text-ink">
          Max:{' '}
          {sortBy === 'savings'
            ? formatIndianRupeesCompact(maxChartCount)
            : `${maxChartCount} ${sortBy === 'approved' ? 'approved' : 'Kaizens'}`}
        </span>
      </div>
    </Card>
  );
}
