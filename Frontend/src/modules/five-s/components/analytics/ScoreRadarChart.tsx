import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Button, EmptyState, Table, Td, Th, Tr } from '../../../../ui';
import type { AnalyticsTargetThresholds } from '../../types';
import { formatScoreValue, getRadarSeriesStyle, getScoreBandBadgeTone } from './chartUtils';

export interface RadarAxisItem {
  key: string;
  shortLabel: string;
  fullLabel: string;
  subtitle?: string;
}

export interface RadarSeriesItem {
  key: string;
  label: string;
  values: Array<number | null>;
}

interface ScoreRadarChartProps {
  axes: RadarAxisItem[];
  series: RadarSeriesItem[];
  targets: AnalyticsTargetThresholds;
  ariaLabel: string;
  tooFewAxesMessage?: string;
  emptyTitle?: string;
  emptyBody?: string;
}

function defaultActiveSeriesKeys(series: RadarSeriesItem[]): string[] {
  const withData = series.filter((s) => s.values.some((v) => v !== null)).map((s) => s.key);
  return withData.slice(-3);
}

export const ScoreRadarChart: React.FC<ScoreRadarChartProps> = ({
  axes,
  series,
  targets,
  ariaLabel,
  tooFewAxesMessage,
  emptyTitle = 'No radar data yet',
  emptyBody = 'No 5S audit scores were recorded for the selected filters.',
}) => {
  const seriesSignature = series
    .map((s) => `${s.key}:${s.values.some((v) => v !== null) ? '1' : '0'}`)
    .join('|');

  const [activeKeys, setActiveKeys] = useState<string[]>(() => defaultActiveSeriesKeys(series));
  const [hoveredAxisIdx, setHoveredAxisIdx] = useState<number | null>(null);

  useEffect(() => {
    setActiveKeys(defaultActiveSeriesKeys(series));
    setHoveredAxisIdx(null);
  }, [seriesSignature]);

  const seriesWithData = useMemo(
    () => new Set(series.filter((s) => s.values.some((v) => v !== null)).map((s) => s.key)),
    [series]
  );

  const toggleSeries = (key: string) => {
    setActiveKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  if (axes.length < 3) {
    return (
      <EmptyState
        title="Comparison needs at least 3 axes"
        body={tooFewAxesMessage || 'Select a broader zone scope with at least 3 axes to display the radar.'}
      />
    );
  }

  if (seriesWithData.size === 0) {
    return <EmptyState title={emptyTitle} body={emptyBody} />;
  }

  const cx = 240;
  const cy = 195;
  const maxR = 132;
  const n = axes.length;

  const getCoord = (axisIdx: number, valPct: number, extraR = 0) => {
    const angle = (Math.PI * 2 * axisIdx) / n - Math.PI / 2;
    const norm = Math.max(0, Math.min(1, valPct / 100));
    const r = norm * maxR + extraR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      cos: Math.cos(angle),
      sin: Math.sin(angle),
    };
  };

  const activeSeriesList = series
    .map((s, idx) => ({ item: s, index: idx }))
    .filter(({ item }) => activeKeys.includes(item.key));

  const ringValues = [25, 50, targets.zero_pct, targets.hundred_pct, 100].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );

  const hoveredAxis = hoveredAxisIdx !== null ? axes[hoveredAxisIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {series.map((s, idx) => {
          const hasData = seriesWithData.has(s.key);
          const active = activeKeys.includes(s.key);
          const style = getRadarSeriesStyle(idx);
          return (
            <Button
              key={s.key}
              type="button"
              size="sm"
              disabled={!hasData}
              variant={active ? 'primary' : 'secondary'}
              onClick={() => toggleSeries(s.key)}
            >
              <span
                className="inline-block w-3 h-0.5 shrink-0"
                style={{
                  backgroundColor: active ? 'var(--color-surface)' : style.stroke,
                }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </Button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6 overflow-x-auto rounded-md border border-line bg-surface p-2">
          <svg
            viewBox="0 0 480 390"
            className="w-full max-w-[480px] min-w-[360px] mx-auto h-auto block"
            role="img"
            aria-label={ariaLabel}
          >
            {ringValues.map((ring) => {
              const r = (ring / 100) * maxR;
              const isTargetRing = ring === targets.zero_pct || ring === targets.hundred_pct;
              return (
                <g key={ring}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={
                      ring === targets.hundred_pct
                        ? 'var(--color-ok)'
                        : ring === targets.zero_pct
                          ? 'var(--color-warn)'
                          : 'var(--color-line)'
                    }
                    strokeWidth={isTargetRing ? '1.25' : '1'}
                    strokeDasharray={isTargetRing ? '4 3' : undefined}
                  />
                  <text x={cx + 4} y={cy - r + 11} fontSize="10" fill="var(--color-ink-muted)">
                    {ring}%
                  </text>
                </g>
              );
            })}

            {axes.map((axis, idx) => {
              const outer = getCoord(idx, 100);
              const lbl = getCoord(idx, 100, 18);
              const textAnchor =
                Math.abs(lbl.cos) < 0.2 ? 'middle' : lbl.cos > 0 ? 'start' : 'end';
              return (
                <g
                  key={axis.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredAxisIdx(idx)}
                  onMouseLeave={() => setHoveredAxisIdx((prev) => (prev === idx ? null : prev))}
                  onClick={() => setHoveredAxisIdx((prev) => (prev === idx ? null : idx))}
                >
                  <title>{`${axis.shortLabel}: ${axis.fullLabel}`}</title>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke={hoveredAxisIdx === idx ? 'var(--color-brand)' : 'var(--color-line)'}
                    strokeWidth={hoveredAxisIdx === idx ? '1.75' : '1'}
                  />
                  <text
                    x={lbl.x}
                    y={lbl.y + 4}
                    textAnchor={textAnchor}
                    fontSize="11"
                    fontWeight={hoveredAxisIdx === idx ? '600' : '500'}
                    fill="var(--color-ink)"
                  >
                    {axis.shortLabel}
                  </text>
                </g>
              );
            })}

            {activeSeriesList.map(({ item, index }) => {
              const style = getRadarSeriesStyle(index);
              const coords = item.values.map((v, axisIdx) =>
                v !== null ? getCoord(axisIdx, v) : null
              );
              const allPresent = coords.every((c) => c !== null);

              const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
              for (let i = 0; i < n; i++) {
                const a = coords[i];
                const b = coords[(i + 1) % n];
                if (a && b) {
                  segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
                }
              }

              return (
                <g key={item.key}>
                  {allPresent && (
                    <polygon
                      points={coords.map((c) => `${c!.x},${c!.y}`).join(' ')}
                      fill={style.stroke}
                      fillOpacity="0.08"
                      stroke="none"
                    />
                  )}
                  {segments.map((seg, segIdx) => (
                    <line
                      key={segIdx}
                      x1={seg.x1}
                      y1={seg.y1}
                      x2={seg.x2}
                      y2={seg.y2}
                      stroke={style.stroke}
                      strokeWidth="2"
                      strokeDasharray={style.dashArray}
                    />
                  ))}
                  {coords.map((pt, axisIdx) => {
                    if (!pt) return null;
                    const val = item.values[axisIdx];
                    return (
                      <circle
                        key={axisIdx}
                        cx={pt.x}
                        cy={pt.y}
                        r={hoveredAxisIdx === axisIdx ? '5' : '3.75'}
                        fill={style.stroke}
                        stroke="var(--color-surface)"
                        strokeWidth="1.5"
                      >
                        <title>{`${axes[axisIdx].fullLabel} · ${item.label}: ${formatScoreValue(val)}`}</title>
                      </circle>
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {hoveredAxis && hoveredAxisIdx !== null && (
            <div className="mt-2 px-3 py-2 rounded-md border border-line bg-sunken/50 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-ink">{hoveredAxis.fullLabel}</div>
                {hoveredAxis.subtitle && <div className="text-ink-muted">{hoveredAxis.subtitle}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                {activeSeriesList.map(({ item }) => {
                  const val = item.values[hoveredAxisIdx] ?? null;
                  return (
                    <Badge key={item.key} tone={getScoreBandBadgeTone(val, targets)}>
                      {item.label}: {formatScoreValue(val)}
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 overflow-x-auto max-h-[390px] overflow-y-auto rounded-md border border-line">
          <Table className="border-0 rounded-none">
            <thead>
              <tr>
                <Th>Axis</Th>
                {activeSeriesList.length === 0 ? (
                  <Th>Notice</Th>
                ) : (
                  activeSeriesList.map(({ item }) => (
                    <Th key={item.key} numeric>
                      {item.label}
                    </Th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {axes.map((axis, axisIdx) => (
                <Tr
                  key={axis.key}
                  onMouseEnter={() => setHoveredAxisIdx(axisIdx)}
                  onMouseLeave={() => setHoveredAxisIdx((prev) => (prev === axisIdx ? null : prev))}
                >
                  <Td>
                    <div className="font-semibold text-xs text-ink">{axis.shortLabel}</div>
                    <div className="text-xs text-ink-muted">{axis.fullLabel}</div>
                  </Td>
                  {activeSeriesList.length === 0 ? (
                    <Td className="text-xs text-ink-muted">Toggle a series above</Td>
                  ) : (
                    activeSeriesList.map(({ item }) => {
                      const val = item.values[axisIdx] ?? null;
                      return (
                        <Td key={item.key} numeric className="font-medium">
                          <Badge tone={getScoreBandBadgeTone(val, targets)}>
                            {formatScoreValue(val)}
                          </Badge>
                        </Td>
                      );
                    })
                  )}
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </div>
    </div>
  );
};

