import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { Badge, Button, Card } from '../../../../ui';
import { DrillBreadcrumbItem, SFC_PALETTE } from './SfcPowerBiCard';
import { SfcPowerBiDrillCharts } from './SfcPowerBiDrillCharts';

export interface SfcStandardRecord {
  id: string;
  code: string;
  title: string;
  level1: string;
  level2: string;
  level3: string;
  owner: string;
  status: 'Completed' | 'In-Progress' | 'Open';
  rawStatus: string;
  period: string;
  metricValue: number;
}

interface SfcModuleStandardDrillBoardProps {
  moduleTitle: string;
  moduleSubtitle: string;
  moduleBadge: string;
  accentColor?: 'emerald' | 'indigo' | 'sky' | 'amber' | 'rose' | 'violet';
  level1Label: string;
  level2Label: string;
  level3Label: string;
  metricLabel: string;
  metricFormatter?: (val: number) => string;
  metricIsAverage?: boolean;
  records: SfcStandardRecord[];
  onSelectRecord?: (id: string) => void;
}

export function SfcModuleStandardDrillBoard({
  moduleTitle,
  moduleSubtitle,
  moduleBadge,
  accentColor = 'sky',
  level1Label,
  level2Label,
  level3Label,
  metricLabel,
  metricFormatter = (v) => v.toLocaleString('en-IN'),
  metricIsAverage = false,
  records
}: SfcModuleStandardDrillBoardProps) {
  const [drillLevel, setDrillLevel] = useState<number>(0);
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);
  const [selectedOwner, setSelectedOwner] = useState<string | null>(null);
  const [statusSlicer, setStatusSlicer] = useState<'ALL' | 'Completed' | 'In-Progress' | 'Open'>('ALL');
  const [drillModeActive, setDrillModeActive] = useState<boolean>(true);
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  const activeRecords = useMemo(() => {
    return records.filter(r => {
      if (statusSlicer !== 'ALL' && r.status !== statusSlicer) return false;
      if (selectedL1 && r.level1 !== selectedL1) return false;
      if (selectedL2 && r.level2 !== selectedL2) return false;
      if (selectedL3 && r.level3 !== selectedL3) return false;
      if (selectedOwner && r.owner !== selectedOwner) return false;
      return true;
    });
  }, [records, statusSlicer, selectedL1, selectedL2, selectedL3, selectedOwner]);

  const moduleToppers = useMemo(() => {
    const map: Record<string, { name: string; dept: string; count: number; completed: number; metricSum: number }> = {};
    records.forEach(r => {
      const owner = r.owner || 'Shopfloor Team';
      if (!map[owner]) {
        map[owner] = { name: owner, dept: r.level1, count: 0, completed: 0, metricSum: 0 };
      }
      map[owner].count += 1;
      if (r.status === 'Completed') map[owner].completed += 1;
      map[owner].metricSum += r.metricValue;
    });
    return Object.values(map)
      .map(t => ({
        ...t,
        metricDisplay: metricIsAverage && t.count > 0 ? Math.round(t.metricSum / t.count) : t.metricSum
      }))
      .sort((a, b) => b.count - a.count || b.metricDisplay - a.metricDisplay)
      .slice(0, 3);
  }, [records, metricIsAverage]);

  const drillChartData = useMemo(() => {
    const groups: Record<string, {
      name: string;
      count: number;
      completed: number;
      inProgress: number;
      open: number;
      metricSum: number;
    }> = {};

    activeRecords.forEach(r => {
      const key =
        drillLevel === 0 ? r.level1 :
        drillLevel === 1 ? r.level2 :
        drillLevel === 2 ? r.level3 :
        r.owner || r.code;

      if (!groups[key]) {
        groups[key] = { name: key, count: 0, completed: 0, inProgress: 0, open: 0, metricSum: 0 };
      }
      groups[key].count += 1;
      if (r.status === 'Completed') groups[key].completed += 1;
      else if (r.status === 'In-Progress') groups[key].inProgress += 1;
      else groups[key].open += 1;
      groups[key].metricSum += r.metricValue;
    });

    const sorted = Object.values(groups)
      .map(g => ({
        ...g,
        metricDisplay: metricIsAverage && g.count > 0 ? Math.round(g.metricSum / g.count) : g.metricSum
      }))
      .sort((a, b) => b.count - a.count);

    const totalCount = sorted.reduce((s, i) => s + i.count, 0);
    let cumulative = 0;
    return sorted.map(item => {
      cumulative += item.count;
      return {
        ...item,
        cumulativePct: totalCount > 0 ? Math.round((cumulative / totalCount) * 100) : 0
      };
    });
  }, [activeRecords, drillLevel, metricIsAverage]);

  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, { name: string; count: number; metricSum: number }> = {};
    activeRecords.forEach(r => {
      const k = r.level3 || 'General';
      if (!counts[k]) counts[k] = { name: k, count: 0, metricSum: 0 };
      counts[k].count += 1;
      counts[k].metricSum += r.metricValue;
    });
    const total = activeRecords.length || 1;
    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .map((c, idx) => ({
        ...c,
        pct: Math.round((c.count / total) * 100),
        color: SFC_PALETTE.categorical[idx % SFC_PALETTE.categorical.length]
      }));
  }, [activeRecords]);

  const handleBarClick = (entry: any) => {
    if (!entry || !entry.name) return;
    const clickedName = entry.name;

    if (!drillModeActive) {
      if (drillLevel === 0) setSelectedL1(prev => (prev === clickedName ? null : clickedName));
      else if (drillLevel === 1) setSelectedL2(prev => (prev === clickedName ? null : clickedName));
      else if (drillLevel === 2) setSelectedL3(prev => (prev === clickedName ? null : clickedName));
      return;
    }

    if (drillLevel === 0) {
      setSelectedL1(clickedName);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setSelectedL2(clickedName);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setSelectedL3(clickedName);
      setDrillLevel(3);
    }
  };

  const handleDrillUp = () => {
    if (drillLevel === 3) {
      setSelectedL3(null);
      setDrillLevel(2);
    } else if (drillLevel === 2) {
      setSelectedL2(null);
      setDrillLevel(1);
    } else if (drillLevel === 1) {
      setSelectedL1(null);
      setDrillLevel(0);
    }
  };

  const handleDrillToLevel = (targetLevel: number) => {
    if (targetLevel <= 0) {
      setSelectedL1(null);
      setSelectedL2(null);
      setSelectedL3(null);
      setDrillLevel(0);
    } else if (targetLevel === 1) {
      setSelectedL2(null);
      setSelectedL3(null);
      setDrillLevel(1);
    } else if (targetLevel === 2) {
      setSelectedL3(null);
      setDrillLevel(2);
    }
  };

  const handleResetAll = () => {
    setSelectedL1(null);
    setSelectedL2(null);
    setSelectedL3(null);
    setSelectedOwner(null);
    setDrillLevel(0);
    setStatusSlicer('ALL');
  };

  const breadcrumbs: DrillBreadcrumbItem[] = [
    { label: `All ${level1Label}`, value: selectedL1 || undefined, level: 0 },
    ...(drillLevel >= 1 ? [{ label: level2Label, value: selectedL2 || undefined, level: 1 }] : []),
    ...(drillLevel >= 2 ? [{ label: level3Label, value: selectedL3 || undefined, level: 2 }] : []),
    ...(drillLevel >= 3 ? [{ label: 'Contributors / Records', level: 3 }] : [])
  ];

  const currentDimensionLabel =
    drillLevel === 0 ? level1Label :
    drillLevel === 1 ? level2Label :
    drillLevel === 2 ? level3Label :
    'Contributor / Owner';

  return (
    <Card
      padding="md"
      data-theme={darkTheme ? 'control-room' : undefined}
      className="bg-surface text-ink space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="neutral">{moduleBadge}</Badge>
            {(selectedL1 || selectedL2 || selectedL3 || selectedOwner || statusSlicer !== 'ALL') && (
              <Button type="button" size="sm" variant="danger" icon={RotateCcw} onClick={handleResetAll}>
                Reset filters &amp; drill
              </Button>
            )}
          </div>
          <h3 className="text-base font-semibold text-ink mt-1">
            {moduleTitle}
          </h3>
          <p className="text-xs text-ink-muted">
            {moduleSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center rounded-md p-0.5 border border-line bg-sunken text-xs gap-0.5">
            {(['ALL', 'Completed', 'In-Progress', 'Open'] as const).map(st => (
              <Button
                key={st}
                type="button"
                size="sm"
                variant={statusSlicer === st ? 'primary' : 'ghost'}
                onClick={() => setStatusSlicer(st)}
              >
                {st === 'ALL' ? 'All' : st}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setDarkTheme(!darkTheme)}
          >
            {darkTheme ? 'Light theme' : 'Control room theme'}
          </Button>
        </div>
      </div>

      {moduleToppers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {moduleToppers.map((topper, idx) => {
            const isSelected = selectedOwner === topper.name;
            const rankBadge = idx === 0 ? 'Rank 1' : idx === 1 ? 'Rank 2' : 'Rank 3';

            return (
              <button
                key={topper.name}
                type="button"
                onClick={() => setSelectedOwner(prev => (prev === topper.name ? null : topper.name))}
                className={`text-left p-3.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-3 bg-surface ${
                  isSelected ? 'border-brand ring-1 ring-brand' : 'border-line hover:bg-sunken'
                }`}
              >
                <div className="min-w-0">
                  <Badge tone={idx === 0 ? 'warn' : idx === 1 ? 'info' : 'ok'}>{rankBadge}</Badge>
                  <h4 className="text-sm font-semibold text-ink truncate mt-1">
                    {topper.name}
                  </h4>
                  <span className="text-xs text-ink-muted block truncate">
                    Zone: {topper.dept}
                  </span>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <span className="text-base font-semibold text-brand-ink block">
                    {topper.count} logs
                  </span>
                  <span className="text-xs text-ink-muted block">
                    {metricLabel}: {metricFormatter(topper.metricDisplay)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <SfcPowerBiDrillCharts
        darkTheme={darkTheme}
        accentColor={accentColor}
        currentDimensionLabel={currentDimensionLabel}
        level1Label={level1Label}
        level2Label={level2Label}
        level3Label={level3Label}
        metricLabel={metricLabel}
        metricFormatter={metricFormatter}
        drillLevel={drillLevel}
        breadcrumbs={breadcrumbs}
        drillModeActive={drillModeActive}
        onDrillUp={handleDrillUp}
        onDrillToLevel={handleDrillToLevel}
        onExpandNextLevel={() => setDrillLevel(prev => Math.min(3, prev + 1))}
        onToggleDrillMode={() => setDrillModeActive(prev => !prev)}
        drillChartData={drillChartData}
        categoryBreakdown={categoryBreakdown}
        activeRecordsCount={activeRecords.length}
        selectedL3={selectedL3}
        onBarClick={handleBarClick}
        onToggleL3={(name) => setSelectedL3(prev => (prev === name ? null : name))}
      />
    </Card>
  );
}
