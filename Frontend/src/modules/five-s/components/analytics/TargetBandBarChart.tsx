import React, { useState } from 'react';
import { Badge, EmptyState } from '../../../../ui';
import type { AnalyticsTargetThresholds } from '../../types';
import {
  formatScoreValue,
  getScoreBandBadgeTone,
  getScoreBandFill,
  getScoreBandLabel,
} from './chartUtils';

export interface BarChartDatum {
  key: string;
  shortLabel: string;
  fullLabel: string;
  subtitle?: string;
  value: number | null;
  count?: number;
}

interface TargetBandBarChartProps {
  items: BarChartDatum[];
  targets?: AnalyticsTargetThresholds;
  maxLine?: { value: number; label: string };
  maxValue?: number;
  unit?: string;
  decimals?: number;
  ticks?: number[];
  compact?: boolean;
  rotateLabels?: boolean;
  minStepPx?: number;
  ariaLabel: string;
  emptyTitle?: string;
  emptyBody?: string;
}

export const TargetBandBarChart: React.FC<TargetBandBarChartProps> = ({
  items,
  targets,
  maxLine,
  maxValue = 100,
  unit = '%',
  decimals = 1,
  ticks = [0, 25, 50, 75, 100],
  compact = false,
  rotateLabels = false,
  minStepPx,
  ariaLabel,
  emptyTitle = 'No data available',
  emptyBody = 'No 5S audits match the selected filters for this period.',
}) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const hasAnyData = items.some((item) => item.value !== null);
  if (!hasAnyData) {
    return <EmptyState title={emptyTitle} body={emptyBody} />;
  }

  const count = Math.max(1, items.length);
  const chartLeft = compact ? 38 : 46;
  const chartRightPad = compact ? 14 : 24;
  const chartTop = compact ? 22 : 24;
  const chartH = compact ? 115 : 195;
  const chartBottom = chartTop + chartH;
  const bottomMargin = rotateLabels ? 86 : compact ? 28 : 34;
  const svgH = chartBottom + bottomMargin;

  const baseStep = compact ? 42 : rotateLabels ? 44 : 68;
  const step = Math.max(minStepPx ?? baseStep, Math.floor((compact ? 320 : 720) / count));
  const barW = Math.max(compact ? 18 : 22, Math.min(compact ? 30 : 42, step - (compact ? 10 : 14)));
  const svgW = Math.max(compact ? 290 : 480, chartLeft + count * step + chartRightPad);

  const yFor = (val: number) => {
    const clamped = Math.max(0, Math.min(maxValue, val));
    return chartBottom - (clamped / maxValue) * chartH;
  };

  const activeDatum = items.find((i) => i.key === hoveredKey) || null;

  const targetLines = targets
    ? [
        { val: targets.zero_pct, label: `${targets.zero_pct}%`, stroke: 'var(--color-danger)', dash: '3 3' },
        { val: targets.hundred_pct, label: `${targets.hundred_pct}%`, stroke: 'var(--color-ok)', dash: '5 3' },
        { val: targets.two_hundred_pct, label: `${targets.two_hundred_pct}%`, stroke: 'var(--color-ok-ink)', dash: '2 2' },
      ]
    : [];

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-md border border-line bg-surface p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto block"
          style={{ minWidth: compact ? undefined : `${Math.min(svgW, 560)}px` }}
          role="img"
          aria-label={ariaLabel}
        >
          {ticks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line x1={chartLeft} y1={y} x2={svgW - chartRightPad} y2={y} stroke="var(--color-line)" strokeWidth="1" />
                <text
                  x={chartLeft - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={compact ? '10' : '11'}
                  fill="var(--color-ink-muted)"
                >
                  {tick}
                  {unit}
                </text>
              </g>
            );
          })}

          {items.map((item, idx) => {
            const xCenter = chartLeft + idx * step + step / 2;
            const barX = xCenter - barW / 2;
            const barH = item.value !== null ? (Math.max(0, Math.min(maxValue, item.value)) / maxValue) * chartH : 0;
            const barY = chartBottom - barH;
            const fill = getScoreBandFill(item.value, targets);
            const valueText = formatScoreValue(item.value, unit, decimals);

            return (
              <g
                key={item.key}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey((prev) => (prev === item.key ? null : prev))}
                onClick={() => setHoveredKey((prev) => (prev === item.key ? null : item.key))}
              >
                <title>
                  {`${item.fullLabel}${item.subtitle ? ` (${item.subtitle})` : ''}: ${valueText}${
                    item.count !== undefined ? ` (${item.count} answers)` : ''
                  }`}
                </title>
                <rect
                  x={xCenter - step / 2}
                  y={chartTop}
                  width={step}
                  height={chartH}
                  fill="transparent"
                />
                {item.value !== null ? (
                  <>
                    <rect
                      x={barX}
                      y={barY}
                      width={barW}
                      height={Math.max(barH, 2)}
                      rx="2"
                      fill={fill}
                      stroke={hoveredKey === item.key ? 'var(--color-ink)' : 'none'}
                      strokeWidth={hoveredKey === item.key ? '1.5' : '0'}
                    />
                    <text
                      x={xCenter}
                      y={Math.max(12, barY - 5)}
                      textAnchor="middle"
                      fontSize={compact ? '10' : '11'}
                      fontWeight="600"
                      fill="var(--color-ink)"
                    >
                      {valueText}
                    </text>
                  </>
                ) : (
                  <text
                    x={xCenter}
                    y={chartBottom - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--color-ink-faint)"
                  >
                    --
                  </text>
                )}

                {rotateLabels ? (
                  <text
                    x={xCenter}
                    y={chartBottom + 12}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="500"
                    fill="var(--color-ink)"
                    transform={`rotate(-42 ${xCenter} ${chartBottom + 12})`}
                  >
                    {item.shortLabel}
                  </text>
                ) : (
                  <text
                    x={xCenter}
                    y={chartBottom + 16}
                    textAnchor="middle"
                    fontSize={compact ? '10' : '11'}
                    fontWeight="500"
                    fill="var(--color-ink)"
                  >
                    {item.shortLabel}
                  </text>
                )}
              </g>
            );
          })}

          {targetLines.map((tl) => {
            const y = yFor(tl.val);
            return (
              <g key={tl.val} pointerEvents="none">
                <line
                  x1={chartLeft}
                  y1={y}
                  x2={svgW - chartRightPad}
                  y2={y}
                  stroke={tl.stroke}
                  strokeWidth="1.25"
                  strokeDasharray={tl.dash}
                />
              </g>
            );
          })}

          {maxLine && (
            <g pointerEvents="none">
              <line
                x1={chartLeft}
                y1={yFor(maxLine.value)}
                x2={svgW - chartRightPad}
                y2={yFor(maxLine.value)}
                stroke="var(--color-ink)"
                strokeWidth="1.75"
                strokeDasharray="5 3"
              />
              <text
                x={svgW - chartRightPad - 4}
                y={yFor(maxLine.value) - 5}
                textAnchor="end"
                fontSize="11"
                fontWeight="600"
                fill="var(--color-ink)"
              >
                {maxLine.label}
              </text>
            </g>
          )}
        </svg>
      </div>

      {activeDatum && (
        <div className="px-3 py-2 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-ink">{activeDatum.fullLabel}</div>
            {activeDatum.subtitle && <div className="text-ink-muted">{activeDatum.subtitle}</div>}
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            {activeDatum.count !== undefined && (
              <span className="text-ink-muted">{activeDatum.count} answer(s)</span>
            )}
            <Badge tone={getScoreBandBadgeTone(activeDatum.value, targets)}>
              {formatScoreValue(activeDatum.value, unit, decimals)}
            </Badge>
            {targets && (
              <span className="text-ink-muted">{getScoreBandLabel(activeDatum.value, targets)}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

