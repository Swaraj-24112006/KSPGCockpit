import React from 'react';
import { Flame } from 'lucide-react';
import type { DashboardSummary, ZoneCode } from '../types';

interface MinifactoryHeatMapProps {
  heatMap: DashboardSummary['heat_map'];
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
}

function heatCellClass(band: string): string {
  switch (band) {
    case 'OPTIMAL':
      return 'bg-ok-tint border-ok text-ok-ink';
    case 'WATCH':
      return 'bg-ok-tint/70 border-ok/60 text-ok-ink';
    case 'WARNING':
      return 'bg-warn-tint border-warn text-warn-ink';
    case 'CRITICAL':
      return 'bg-danger-tint border-danger text-danger-ink';
    default:
      return 'bg-sunken border-line text-ink-muted';
  }
}

export const MinifactoryHeatMap: React.FC<MinifactoryHeatMapProps> = ({
  heatMap,
  onSelectSubLine,
}) => {
  return (
    <div className="space-y-3">
      <div className="px-3 py-2 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 shrink-0 text-warn" strokeWidth={1.75} />
          <span className="text-xs font-semibold text-ink">Minifactory score distribution heat map</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="text-ok-ink">90%+ Optimal</span>
          <span className="text-ok-ink">85-89% Watch</span>
          <span className="text-warn-ink">78-84% Warning</span>
          <span className="text-danger-ink">&lt;78% Critical</span>
          <span className="text-ink-muted">Pending</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {heatMap.map((mf) => (
          <div
            key={mf.zone}
            className="rounded-lg border border-line bg-surface overflow-hidden"
          >
            <div className="px-3 py-2 border-b border-line bg-sunken/60 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-ink">{mf.name}</div>
                <div className="text-xs text-ink-muted">
                  {mf.cells.length} sub-lines · {mf.distribution.OPTIMAL} optimal · {mf.distribution.CRITICAL} critical · {mf.distribution.PENDING} pending
                </div>
              </div>
              <div className="text-sm font-semibold tabular-nums text-ink">
                {mf.avg_score !== null ? `${mf.avg_score.toFixed(1)}%` : 'Pending'}
              </div>
            </div>

            <div className="p-2.5 grid grid-cols-3 sm:grid-cols-4 gap-2">
              {mf.cells.map((cell) => (
                <button
                  key={cell.sub_line}
                  type="button"
                  onClick={() => onSelectSubLine(cell.zone, cell.sub_line)}
                  className={`rounded-md border px-2.5 py-2 text-left cursor-pointer relative transition-colors hover:bg-sunken ${heatCellClass(
                    cell.heat_band
                  )}`}
                  title={`${cell.sub_line_name}: ${cell.combined_score ?? 'Pending'}`}
                >
                  <div className="text-xs font-semibold truncate">{cell.sub_line}</div>
                  <div className="text-sm font-semibold tabular-nums mt-0.5">
                    {cell.combined_score !== null ? `${cell.combined_score.toFixed(1)}%` : 'Pending'}
                  </div>
                  {cell.open_tickets > 0 && (
                    <span className="mt-1 inline-block px-1.5 py-0.5 rounded-sm bg-surface border border-line text-xs font-semibold text-danger-ink tabular-nums">
                      {cell.open_tickets} open
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
