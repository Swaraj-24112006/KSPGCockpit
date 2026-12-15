import { Award, ChevronRight } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupeesCompact } from '../../../utils';
import { Badge, Card, Spinner } from '../../../ui';
import { cx } from '../../../lib/cx';

interface EmployeeKaizenPodiumProps {
  topThree: EmployeeLeaderboardItem[];
  darkMode: boolean;
  sortLabel: string;
  loadingKaizenId: number | null;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

const RANK_LABELS = ['Rank 1 contributor', 'Rank 2 contributor', 'Rank 3 contributor'] as const;
const RANK_TONES = ['warn', 'info', 'ok'] as const;

export function EmployeeKaizenPodium({
  topThree,
  sortLabel,
  loadingKaizenId,
  onSelectEmployeeKaizen,
}: EmployeeKaizenPodiumProps) {
  if (topThree.length < 1) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
          <Award className="w-4 h-4 text-brand" strokeWidth={1.75} />
          <span>Kaizen champions podium</span>
        </div>
        <span className="text-xs text-ink-muted">Ranked by {sortLabel}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.slice(0, 3).map((emp, idx) => {
          const isLoading = loadingKaizenId === emp.latestKaizenId;
          return (
            <Card
              key={emp.name}
              stripe={idx === 0 ? 'warn' : idx === 1 ? 'brand' : 'ok'}
              className={cx(
                'cursor-pointer hover:bg-sunken transition-colors flex flex-col justify-between gap-3',
                idx === 0 ? 'order-1 md:order-2' : idx === 1 ? 'order-2 md:order-1' : 'order-3'
              )}
              onClick={() => onSelectEmployeeKaizen(emp)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Badge tone={RANK_TONES[idx]}>{RANK_LABELS[idx]}</Badge>
                  <h3 className="text-sm font-semibold text-ink truncate mt-2" title={emp.name}>
                    {emp.name}
                  </h3>
                  <p className="text-xs text-ink-muted truncate">
                    {emp.departments.join(', ') || 'Plant'}
                  </p>
                </div>
                {isLoading ? (
                  <Spinner size="sm" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-ink-muted shrink-0 mt-1" />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-line tabular-nums">
                <div className="p-2 rounded-md border border-line bg-canvas">
                  <div className="text-xs text-ink-muted">Total Kaizens</div>
                  <div className="text-base font-semibold text-ink">{emp.total}</div>
                </div>
                <div className="p-2 rounded-md border border-line bg-canvas">
                  <div className="text-xs text-ink-muted">Savings</div>
                  <div className="text-sm font-semibold text-ok-ink truncate">
                    {formatIndianRupeesCompact(emp.savings)}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
