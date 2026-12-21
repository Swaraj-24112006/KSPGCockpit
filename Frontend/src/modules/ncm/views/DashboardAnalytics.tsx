import React from 'react';
import { AlertTriangle, BarChart3 } from 'lucide-react';
import { Card } from '../../../ui';
import type { AnalyticsSummaryDto } from '../types';

interface DashboardAnalyticsProps {
  analytics: AnalyticsSummaryDto | null;
}

export const DashboardAnalytics: React.FC<DashboardAnalyticsProps> = ({ analytics }) => {
  if (!analytics) return null;
  const pareto = Array.isArray(analytics.pareto) ? analytics.pareto : [];
  const buckets = Array.isArray(analytics.buckets) ? analytics.buckets : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-3">
          <BarChart3 className="w-4 h-4 text-brand shrink-0" />
          Defect pareto breakdown
        </div>
        <div className="space-y-2.5">
          {pareto.slice(0, 5).map((p) => (
            <div key={p.defect_category} className="space-y-1">
              <div className="flex justify-between gap-2 text-xs">
                <span className="text-ink truncate">{p.defect_category}</span>
                <span className="text-ink-muted tabular-nums shrink-0">
                  {p.count} ({p.percentage.toFixed(0)}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-sunken overflow-hidden">
                <div
                  className="h-full bg-brand"
                  style={{ width: `${Math.min(100, p.percentage)}%` }}
                />
              </div>
            </div>
          ))}
          {pareto.length === 0 && (
            <p className="text-xs text-ink-muted">No defect data recorded yet.</p>
          )}
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-2 text-sm font-semibold text-ink mb-3">
          <AlertTriangle className="w-4 h-4 text-warn shrink-0" />
          Quarantine ageing buckets
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {buckets.map((b) => (
            <div
              key={b.key}
              className="bg-sunken border border-line rounded-md p-3"
            >
              <div className="text-xs text-ink-muted">{b.label}</div>
              <div className="text-lg font-semibold text-ink mt-1 tabular-nums">
                {b.count}
              </div>
              <div className="text-xs text-brand-ink tabular-nums">
                ${Number(b.value_usd).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
