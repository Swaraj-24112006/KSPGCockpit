import React from 'react';
import { Stat } from '../../../ui';
import type { DashboardSummary } from '../types';

interface TrendChartProps {
  trends: DashboardSummary['trends'];
  counts: DashboardSummary['counts'];
}

export const TrendChart: React.FC<TrendChartProps> = ({ trends, counts }) => {
  const plotted = trends.map((pt, idx) => ({
    ...pt,
    x: 52 + idx * 42,
    y: pt.avg_score !== null ? 180 - (Math.max(0, Math.min(100, pt.avg_score)) / 100) * 150 : null,
  }));

  const linePoints = plotted
    .filter((p) => p.y !== null)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  return (
    <div className="p-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-8 rounded-md border border-line bg-sunken/40 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-ink">14-day effective 5S score trend</span>
          <span className="text-xs font-medium text-ink-muted">Target 90%</span>
        </div>
        <svg viewBox="0 0 640 210" className="w-full h-auto" role="img" aria-label="14-day score trend">
          {[0, 25, 50, 75, 90, 100].map((v) => {
            const y = 180 - (v / 100) * 150;
            return (
              <g key={v}>
                <line x1="40" y1={y} x2="620" y2={y} stroke="var(--color-line)" strokeWidth="1" />
                <text x="34" y={y + 4} textAnchor="end" fontSize="9.5" fill="var(--color-ink-muted)">
                  {v}%
                </text>
              </g>
            );
          })}
          <line
            x1="40"
            y1={180 - 0.9 * 150}
            x2="620"
            y2={180 - 0.9 * 150}
            stroke="var(--color-ink)"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          {linePoints && (
            <polyline fill="none" stroke="var(--color-brand)" strokeWidth="2.5" points={linePoints} />
          )}
          {plotted.map((pt) => (
            <g key={pt.date}>
              {pt.y !== null && (
                <>
                  <circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--color-brand)" />
                  <text
                    x={pt.x}
                    y={pt.y - 7}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="600"
                    fill="var(--color-ink)"
                  >
                    {pt.avg_score}%
                  </text>
                </>
              )}
              <text x={pt.x} y="198" textAnchor="middle" fontSize="8.5" fill="var(--color-ink-muted)">
                {pt.date.slice(5)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-3">
        <Stat
          label="Plant combined score"
          value={`${counts.overall_plant_score.toFixed(1)}%`}
          tone={counts.overall_plant_score >= 90 ? 'ok' : counts.overall_plant_score >= 75 ? 'warn' : 'danger'}
        />
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Average TAT mark" value={`${counts.avg_tat_mark}/100`} />
          <Stat
            label="Escalated tickets"
            value={counts.escalated_tickets}
            tone={counts.escalated_tickets > 0 ? 'danger' : 'ok'}
          />
        </div>
      </div>
    </div>
  );
};
