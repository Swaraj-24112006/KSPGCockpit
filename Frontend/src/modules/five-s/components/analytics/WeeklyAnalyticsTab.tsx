import React, { useEffect, useMemo, useState } from 'react';
import { Badge, Select } from '../../../../ui';
import type { AnalyticsWeekKey, DashboardAnalyticsData, ZoneCode, ZoneItem } from '../../types';
import { formatScoreValue, getScoreBandBadgeTone } from './chartUtils';
import { ScoreRadarChart } from './ScoreRadarChart';
import { TargetBandBarChart } from './TargetBandBarChart';

interface WeeklyAnalyticsTabProps {
  data: DashboardAnalyticsData;
  zones: ZoneItem[];
}

export const WeeklyAnalyticsTab: React.FC<WeeklyAnalyticsTabProps> = ({ data, zones }) => {
  const { sub_line: subLineTargets } = data.targets;
  const subLines = data.weekly.sub_lines;
  const requiresC1Zone = subLines.length > 12;

  const availableC1Zones = useMemo(() => {
    const present = new Set(subLines.map((s) => s.zone));
    return zones.filter((z) => present.has(z.code));
  }, [subLines, zones]);

  const [c1Zone, setC1Zone] = useState<ZoneCode>(() => availableC1Zones[0]?.code || 'MF1');
  const [rankingPeriod, setRankingPeriod] = useState<'MONTH' | AnalyticsWeekKey>('MONTH');

  useEffect(() => {
    if (availableC1Zones.length > 0 && !availableC1Zones.some((z) => z.code === c1Zone)) {
      setC1Zone(availableC1Zones[0].code);
    }
  }, [availableC1Zones, c1Zone]);

  const c1SubLines = useMemo(() => {
    if (!requiresC1Zone) return subLines;
    return subLines.filter((sl) => sl.zone === c1Zone);
  }, [requiresC1Zone, subLines, c1Zone]);

  const c1Axes = useMemo(
    () =>
      c1SubLines.map((sl) => ({
        key: sl.code,
        shortLabel: sl.code,
        fullLabel: sl.name,
        subtitle: sl.zone_name,
      })),
    [c1SubLines]
  );

  const c1Series = useMemo(
    () =>
      data.weekly.weeks.map((wk) => ({
        key: wk,
        label: wk,
        values: c1SubLines.map((sl) => sl.weeks[wk] ?? null),
      })),
    [data.weekly.weeks, c1SubLines]
  );

  const c2PlantItems = useMemo(() => {
    const items = data.weekly.weeks.map((wk) => ({
      key: wk,
      shortLabel: wk,
      fullLabel: `Plant level · ${wk} (${data.month})`,
      value: data.weekly.plant.weeks[wk] ?? null,
    }));
    items.push({
      key: 'MONTH_AVG',
      shortLabel: 'Month avg',
      fullLabel: `Plant level · ${data.month} average`,
      value: data.weekly.plant.month_avg,
    });
    return items;
  }, [data.weekly, data.month]);

  const c4RankedItems = useMemo(() => {
    const rows = subLines
      .map((sl) => ({
        key: sl.code,
        shortLabel: sl.code,
        fullLabel: `${sl.name} (${sl.zone})`,
        subtitle: `${sl.audit_count} audit(s) in ${data.month}`,
        value: rankingPeriod === 'MONTH' ? sl.month_avg : sl.weeks[rankingPeriod] ?? null,
      }))
      .filter((row) => row.value !== null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return rows;
  }, [subLines, rankingPeriod, data.month]);

  const missingRankingCount = subLines.length - c4RankedItems.length;

  return (
    <div className="space-y-5">
      {/* C1: Line-wise radar */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C1 · Line-wise weekly radar</h4>
            <p className="text-xs text-ink-muted">
              {requiresC1Zone
                ? `More than 12 sub-lines in scope (${subLines.length}); select a zone to compare its lines.`
                : `One axis per sub-line (${c1SubLines.length}), showing latest three weeks with data by default.`}
            </p>
          </div>
          {requiresC1Zone && availableC1Zones.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="c1-zone-select" className="text-xs font-medium text-ink-muted">
                Radar zone
              </label>
              <Select
                id="c1-zone-select"
                value={c1Zone}
                onChange={(e) => setC1Zone(e.target.value as ZoneCode)}
                className="w-auto min-w-[160px]"
              >
                {availableC1Zones.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.short_name} — {z.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <ScoreRadarChart
          axes={c1Axes}
          series={c1Series}
          targets={subLineTargets}
          ariaLabel="Line-wise weekly 5S radar"
          emptyTitle="No weekly line data"
          emptyBody={`No audits found in ${data.month} for ${requiresC1Zone ? c1Zone : 'this selection'}.`}
        />
      </section>

      {/* C2: Plant level by week */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C2 · Plant level by week</h4>
            <p className="text-xs text-ink-muted">
              Mean of audited sub-lines per week (W1 to W5) and month average for {data.month}.
            </p>
          </div>
          <Badge tone={getScoreBandBadgeTone(data.weekly.plant.month_avg, subLineTargets)}>
            Month avg: {formatScoreValue(data.weekly.plant.month_avg)}
          </Badge>
        </div>

        <TargetBandBarChart
          items={c2PlantItems}
          targets={subLineTargets}
          ariaLabel="Plant level weekly scores"
          emptyTitle="No plant weekly data"
          emptyBody={`No 5S audits found for ${data.month}.`}
        />
      </section>

      {/* C3: Line-wise small charts */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-ink">C3 · Line-wise weekly breakdown</h4>
          <p className="text-xs text-ink-muted">
            Individual W1 to W5 and month average per sub-line ({subLines.length} in scope).
          </p>
        </div>

        <div className="max-h-[720px] overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {subLines.map((sl) => {
            const lineItems = [
              ...data.weekly.weeks.map((wk) => ({
                key: wk,
                shortLabel: wk,
                fullLabel: `${sl.name} · ${wk}`,
                subtitle: sl.zone_name,
                value: sl.weeks[wk] ?? null,
              })),
              {
                key: 'AVG',
                shortLabel: 'Avg',
                fullLabel: `${sl.name} · Month average`,
                subtitle: `${sl.audit_count} audit(s)`,
                value: sl.month_avg,
              },
            ];
            return (
              <div key={sl.code} className="rounded-md border border-line bg-surface p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-ink">{sl.code}</div>
                    <div className="text-xs text-ink-muted">{sl.name}</div>
                  </div>
                  <Badge tone={getScoreBandBadgeTone(sl.month_avg, subLineTargets)}>
                    {formatScoreValue(sl.month_avg)}
                  </Badge>
                </div>
                <TargetBandBarChart
                  items={lineItems}
                  targets={subLineTargets}
                  compact
                  ariaLabel={`${sl.code} weekly scores`}
                  emptyTitle="No audits"
                  emptyBody={`No audits on ${sl.code} in ${data.month}.`}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* C4: Area ranking */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C4 · Area ranking (high to low)</h4>
            <p className="text-xs text-ink-muted">
              Sub-lines sorted from highest to lowest score
              {missingRankingCount > 0 ? ` (${missingRankingCount} without data excluded)` : ''}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="c4-period-select" className="text-xs font-medium text-ink-muted">
              Period
            </label>
            <Select
              id="c4-period-select"
              value={rankingPeriod}
              onChange={(e) => setRankingPeriod(e.target.value as 'MONTH' | AnalyticsWeekKey)}
              className="w-auto min-w-[140px]"
            >
              <option value="MONTH">Whole month</option>
              {data.weekly.weeks.map((wk) => (
                <option key={wk} value={wk}>
                  {wk}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <TargetBandBarChart
          items={c4RankedItems}
          targets={subLineTargets}
          rotateLabels
          minStepPx={42}
          ariaLabel="Sub-line area ranking"
          emptyTitle="No ranked sub-lines for this period"
          emptyBody={`No audits were recorded in ${rankingPeriod === 'MONTH' ? data.month : `${data.month} ${rankingPeriod}`}.`}
        />
      </section>
    </div>
  );
};

