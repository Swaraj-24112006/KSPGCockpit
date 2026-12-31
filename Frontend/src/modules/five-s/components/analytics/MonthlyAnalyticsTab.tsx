import React, { useMemo } from 'react';
import { Badge } from '../../../../ui';
import type { DashboardAnalyticsData } from '../../types';
import { formatScoreValue, getScoreBandBadgeTone } from './chartUtils';
import { ScoreRadarChart } from './ScoreRadarChart';
import { TargetBandBarChart } from './TargetBandBarChart';

interface MonthlyAnalyticsTabProps {
  data: DashboardAnalyticsData;
}

export const MonthlyAnalyticsTab: React.FC<MonthlyAnalyticsTabProps> = ({ data }) => {
  const { zone: zoneTargets } = data.targets;
  const { zones, months, plant, year } = data.monthly;

  const c5Axes = useMemo(
    () =>
      zones.map((z) => ({
        key: z.zone,
        shortLabel: z.short_name,
        fullLabel: z.name,
      })),
    [zones]
  );

  const c5Series = useMemo(
    () =>
      months.map((m) => ({
        key: m.key,
        label: m.label,
        values: zones.map((z) => z.months[m.key] ?? null),
      })),
    [months, zones]
  );

  const c6PlantItems = useMemo(() => {
    const items = months.map((m) => ({
      key: m.key,
      shortLabel: m.label,
      fullLabel: `Plant level · ${m.label} ${year}`,
      value: plant.months[m.key] ?? null,
    }));
    items.push({
      key: 'YEAR_AVG',
      shortLabel: 'Avg',
      fullLabel: `Plant level · ${year} average`,
      value: plant.year_avg,
    });
    return items;
  }, [months, plant, year]);

  return (
    <div className="space-y-5">
      {/* C5: Zone-wise radar */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-ink">C5 · Zone-wise monthly radar ({year})</h4>
          <p className="text-xs text-ink-muted">
            One axis per zone in scope, showing latest three months with data by default.
          </p>
        </div>

        <ScoreRadarChart
          axes={c5Axes}
          series={c5Series}
          targets={zoneTargets}
          ariaLabel="Zone-wise monthly 5S radar"
          tooFewAxesMessage={`Zone radar compares 3 or more zones. Current filter includes ${zones.length} zone(s); select "All zones" when available or review the monthly charts below.`}
          emptyTitle={`No monthly zone data in ${year}`}
          emptyBody="No 5S audits found for this year under the active filters."
        />
      </section>

      {/* C6: Plant level by month */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-ink">C6 · Plant level by month ({year})</h4>
            <p className="text-xs text-ink-muted">
              Mean of zone monthly scores from January to December plus year average.
            </p>
          </div>
          <Badge tone={getScoreBandBadgeTone(plant.year_avg, zoneTargets)}>
            {year} avg: {formatScoreValue(plant.year_avg)}
          </Badge>
        </div>

        <TargetBandBarChart
          items={c6PlantItems}
          targets={zoneTargets}
          minStepPx={44}
          ariaLabel="Plant level monthly scores"
          emptyTitle={`No plant monthly data in ${year}`}
          emptyBody="No 5S audits found for this year."
        />
      </section>

      {/* C7: Zone-wise small charts */}
      <section className="rounded-md border border-line bg-sunken/20 p-3 space-y-3">
        <div>
          <h4 className="text-sm font-semibold text-ink">C7 · Zone-wise 12-month breakdown ({year})</h4>
          <p className="text-xs text-ink-muted">
            Monthly zone average against 56% / 92% / 96% target lines.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {zones.map((z) => {
            const zoneItems = months.map((m) => ({
              key: m.key,
              shortLabel: m.label,
              fullLabel: `${z.name} · ${m.label} ${year}`,
              value: z.months[m.key] ?? null,
            }));

            return (
              <div key={z.zone} className="rounded-md border border-line bg-surface p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-ink">{z.short_name}</div>
                    <div className="text-xs text-ink-muted">{z.name}</div>
                  </div>
                  <Badge tone={getScoreBandBadgeTone(z.year_avg, zoneTargets)}>
                    {year} avg: {formatScoreValue(z.year_avg)}
                  </Badge>
                </div>
                <TargetBandBarChart
                  items={zoneItems}
                  targets={zoneTargets}
                  compact
                  minStepPx={34}
                  ariaLabel={`${z.short_name} 12-month scores`}
                  emptyTitle="No audits this year"
                  emptyBody={`No audits on ${z.short_name} in ${year}.`}
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

