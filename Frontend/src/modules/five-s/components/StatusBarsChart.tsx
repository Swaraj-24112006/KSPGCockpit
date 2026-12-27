import React, { useMemo, useState } from 'react';
import { EmptyState, Select } from '../../../ui';
import type { DashboardSummary, ZoneCode } from '../types';

interface StatusBarsChartProps {
  floorMap: DashboardSummary['floor_map'];
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
}

export const StatusBarsChart: React.FC<StatusBarsChartProps> = ({ floorMap, onSelectSubLine }) => {
  const [targetPct, setTargetPct] = useState(90);
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');

  const barRows = useMemo(() => {
    return floorMap
      .filter((r) => r.combined_score !== null)
      .filter((r) => (zoneFilter === 'ALL' ? true : r.zone === zoneFilter))
      .sort((a, b) => (b.combined_score ?? 0) - (a.combined_score ?? 0));
  }, [floorMap, zoneFilter]);

  if (barRows.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          title="No audited sub-lines yet"
          body="No 5S audits have been submitted for the selected date and shift filters."
        />
      </div>
    );
  }

  const count = barRows.length;
  const chartLeft = 50;
  const chartTop = 18;
  const chartH = 290;
  const chartBottom = chartTop + chartH;
  const step = Math.max(32, Math.floor(960 / count));
  const barW = Math.max(18, Math.min(34, step - 8));
  const svgW = Math.max(760, chartLeft + count * step + 30);
  const targetY = chartBottom - (targetPct / 100) * chartH;

  return (
    <div className="p-3 space-y-3">
      <div className="px-3 py-2 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-ink-muted">Zone</label>
            <Select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="w-auto min-w-[130px]"
            >
              <option value="ALL">All zones ({barRows.length})</option>
              <option value="MF1">MF1</option>
              <option value="MF2">MF2</option>
              <option value="MF3">MF3</option>
              <option value="M/C">M/C</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-ink-muted">Target line</label>
            <Select
              value={targetPct}
              onChange={(e) => setTargetPct(Number(e.target.value))}
              className="w-auto min-w-[160px]"
            >
              <option value={85}>85%</option>
              <option value={90}>90% (Standard)</option>
              <option value={95}>95% (Excellence)</option>
            </Select>
          </div>
        </div>
        <div className="text-xs font-semibold tabular-nums">
          <span className="text-ok-ink">
            {barRows.filter((r) => (r.combined_score ?? 0) >= targetPct && r.critical_gate_passed).length} above target
          </span>
          <span className="text-ink-muted"> · </span>
          <span className="text-danger-ink">
            {barRows.filter((r) => (r.combined_score ?? 0) < targetPct || !r.critical_gate_passed).length} below target
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-surface p-2">
        <svg viewBox={`0 0 ${svgW} 415`} className="w-full h-auto min-w-[680px] block" role="img" aria-label="5S status bars">
          {[0, 20, 40, 60, 80, 100].map((tick) => {
            const y = chartBottom - (tick / 100) * chartH;
            return (
              <g key={tick}>
                <line x1={chartLeft} y1={y} x2={svgW - 14} y2={y} stroke="var(--color-line)" strokeWidth="1" />
                <text x={chartLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--color-ink-muted)">
                  {tick}%
                </text>
              </g>
            );
          })}

          {barRows.map((row, idx) => {
            const val = row.combined_score ?? 0;
            const x = chartLeft + 8 + idx * step;
            const h = (val / 100) * chartH;
            const y = chartBottom - h;
            const passed = val >= targetPct && row.critical_gate_passed;
            const fill = passed ? 'var(--color-ok)' : 'var(--color-danger)';
            return (
              <g
                key={row.sub_line}
                className="cursor-pointer hover:opacity-85"
                onClick={() => onSelectSubLine(row.zone, row.sub_line)}
              >
                <rect x={x} y={y} width={barW} height={h} fill={fill} rx="2" />
                <text
                  x={x + barW / 2}
                  y={chartBottom + 12}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--color-ink)"
                  transform={`rotate(-45 ${x + barW / 2} ${chartBottom + 12})`}
                >
                  {row.sub_line}
                </text>
              </g>
            );
          })}

          <line x1={chartLeft} y1={targetY} x2={svgW - 14} y2={targetY} stroke="var(--color-ink)" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};
