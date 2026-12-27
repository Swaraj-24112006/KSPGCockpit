import React from 'react';
import { Table, Td, Th, Tr } from '../../../ui';
import type { DashboardSummary } from '../types';

interface TargetRadarChartProps {
  radar: DashboardSummary['radar'];
}

export const TargetRadarChart: React.FC<TargetRadarChartProps> = ({ radar }) => {
  const cx = 210;
  const cy = 190;
  const maxR = 135;
  const n = Math.max(3, radar.length);

  const getPoint = (idx: number, valPct: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const norm = Math.max(0, Math.min(1, valPct / 100));
    const r = norm * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      lx: cx + (maxR + 26) * Math.cos(angle),
      ly: cy + (maxR + 18) * Math.sin(angle),
    };
  };

  const actualPts = radar.map((r, i) => getPoint(i, r.pct ?? 0));
  const targetPts = radar.map((_, i) => getPoint(i, 90));

  return (
    <div className="p-3 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
      <div className="lg:col-span-6 flex flex-col items-center">
        <div className="flex items-center gap-4 text-xs font-semibold mb-1">
          <span className="text-brand-ink">Actual pillar score (%)</span>
          <span className="text-danger-ink">Target (90%)</span>
        </div>
        <svg viewBox="0 0 420 380" className="w-full max-w-[400px] h-auto" role="img" aria-label="5S pillar radar">
          {[25, 50, 75, 90, 100].map((ring) => {
            const r = (ring / 100) * maxR;
            return (
              <g key={ring}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--color-line)" strokeWidth="1" />
                <text x={cx + 4} y={cy - r + 10} fontSize="9" fill="var(--color-ink-muted)">
                  {ring}%
                </text>
              </g>
            );
          })}
          {radar.map((item, idx) => {
            const outer = getPoint(idx, 100);
            return (
              <g key={item.pillar}>
                <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="var(--color-line)" strokeWidth="1" />
                <text
                  x={outer.lx}
                  y={outer.ly}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="var(--color-ink)"
                >
                  {item.pillar.replace(/_/g, ' ')}
                </text>
              </g>
            );
          })}
          <polygon
            points={targetPts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke="var(--color-danger)"
            strokeWidth="1.8"
            strokeDasharray="4 3"
          />
          <polygon
            points={actualPts.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="var(--color-brand-tint)"
            stroke="var(--color-brand)"
            strokeWidth="2.2"
          />
          {actualPts.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="var(--color-brand)" />
          ))}
        </svg>
      </div>

      <div className="lg:col-span-6">
        <Table>
          <thead>
            <tr>
              <Th>5S Pillar</Th>
              <Th numeric>Avg (1-5)</Th>
              <Th numeric>Score %</Th>
              <Th numeric>Answers</Th>
            </tr>
          </thead>
          <tbody>
            {radar.map((row) => (
              <Tr key={row.pillar}>
                <Td className="font-semibold">{row.label}</Td>
                <Td numeric>{row.avg_score !== null ? row.avg_score.toFixed(2) : '--'}</Td>
                <Td
                  numeric
                  className={`font-semibold ${
                    row.pct === null
                      ? 'text-ink-muted'
                      : row.pct >= 90
                        ? 'text-ok-ink'
                        : 'text-warn-ink'
                  }`}
                >
                  {row.pct !== null ? `${row.pct.toFixed(1)}%` : '--'}
                </Td>
                <Td numeric>{row.sample_count}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>
    </div>
  );
};
