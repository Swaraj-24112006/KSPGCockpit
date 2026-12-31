import type { BadgeTone } from '../../../../ui';
import type { AnalyticsTargetThresholds } from '../../types';

export interface SeriesVisualStyle {
  stroke: string;
  dashArray?: string;
}

export const RADAR_SERIES_STYLES: readonly SeriesVisualStyle[] = [
  { stroke: 'var(--color-brand)' },
  { stroke: 'var(--color-ok)', dashArray: '6 3' },
  { stroke: 'var(--color-warn)', dashArray: '3 3' },
  { stroke: 'var(--color-danger)', dashArray: '8 3 2 3' },
  { stroke: 'var(--color-ink)', dashArray: '2 2' },
  { stroke: 'var(--color-brand-strong)', dashArray: '10 3' },
  { stroke: 'var(--color-ok-ink)', dashArray: '5 2 1 2' },
  { stroke: 'var(--color-danger-strong)', dashArray: '4 4' },
  { stroke: 'var(--color-ink-muted)', dashArray: '7 2' },
  { stroke: 'var(--color-brand)', dashArray: '2 4' },
  { stroke: 'var(--color-ok)', dashArray: '9 3 2 3' },
  { stroke: 'var(--color-warn)', dashArray: '6 2 2 2' },
];

export function getRadarSeriesStyle(index: number): SeriesVisualStyle {
  return RADAR_SERIES_STYLES[index % RADAR_SERIES_STYLES.length];
}

export function getScoreBandFill(
  value: number | null,
  targets?: AnalyticsTargetThresholds
): string {
  if (value === null) return 'var(--color-sunken)';
  if (!targets) return 'var(--color-brand)';
  if (value < targets.zero_pct) return 'var(--color-danger)';
  if (value < targets.hundred_pct) return 'var(--color-warn)';
  if (value < targets.two_hundred_pct) return 'var(--color-ok)';
  return 'var(--color-ok-ink)';
}

export function getScoreBandBadgeTone(
  value: number | null,
  targets?: AnalyticsTargetThresholds
): BadgeTone {
  if (value === null) return 'neutral';
  if (!targets) return 'info';
  if (value < targets.zero_pct) return 'danger';
  if (value < targets.hundred_pct) return 'warn';
  return 'ok';
}

export function getScoreBandLabel(
  value: number | null,
  targets?: AnalyticsTargetThresholds
): string {
  if (value === null) return 'No data';
  if (!targets) return 'Score';
  if (value < targets.zero_pct) return `Below 0% target (< ${targets.zero_pct}%)`;
  if (value < targets.hundred_pct) return `0% to 100% band (${targets.zero_pct}–${targets.hundred_pct}%)`;
  if (value < targets.two_hundred_pct) return `100% target achieved (${targets.hundred_pct}–${targets.two_hundred_pct}%)`;
  return `200% target achieved (>= ${targets.two_hundred_pct}%)`;
}

export function formatScoreValue(
  value: number | null,
  unit: string = '%',
  decimals: number = 1
): string {
  if (value === null) return '--';
  return `${decimals === 0 ? Math.round(value) : value.toFixed(decimals)}${unit}`;
}

