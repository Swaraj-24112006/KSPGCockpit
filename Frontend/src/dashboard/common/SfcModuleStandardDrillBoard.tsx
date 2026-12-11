import { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { DrillBreadcrumbItem, SFC_PALETTE } from './PowerBiVisualCard';
import { SfcDrillBoardCharts } from './SfcDrillBoardCharts';

export interface SfcStandardRecord {
  id: string;
  code: string;
  title: string;
  level1: string;       // e.g. Plant / Minifactory / Department
  level2: string;       // e.g. Line / Area / Zone
  level3: string;       // e.g. Category / Pillar / Station / Type
  owner: string;        // e.g. Operator / Auditor / Engineer
  status: 'Completed' | 'In-Progress' | 'Open';
  rawStatus: string;
  period: string;       // e.g. Month or Date
  metricValue: number;  // e.g. Cost Saved ₹, Audit Score %, Quarantine Qty, etc.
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
  // Default to Light Mode
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  // Filter records by active hierarchy path, owner topper click & status slicer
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

  // Compute Top 3 Module Toppers (By Owner / Contributor)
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

  // Group records by current drill level for the Primary Drill-Down Bar + Pareto Combo Chart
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

  // Group by Level 3 (Category / Pillar) for Cross-Filter Distribution Chart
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

  const topGroup = drillChartData[0];

  return (
    <div className={`rounded-2xl p-4 sm:p-5 border space-y-4 transition-colors ${
      darkTheme ? 'bg-[#081221] border-slate-800 text-white' : 'bg-[#F4F6F9] border-[#CBD5E1] text-[#051C2C]'
    }`}>
      {/* Top Executive Ribbon & Slicer Bar */}
      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b pb-3 ${
        darkTheme ? 'border-slate-800' : 'border-[#CBD5E1]'
      }`}>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-mono font-black uppercase px-2.5 py-0.5 rounded-xs tracking-wider ${
              darkTheme ? 'bg-sky-500 text-slate-950' : 'bg-[#051C2C] text-white'
            }`}>
              {moduleBadge} · EXECUTIVE ANALYTICS SUITE
            </span>
            {(selectedL1 || selectedL2 || selectedL3 || selectedOwner || statusSlicer !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-mono font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-xs flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filters &amp; Drill</span>
              </button>
            )}
          </div>
          <h3 className={`text-sm sm:text-base font-black uppercase tracking-tight mt-1 ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
            {moduleTitle}
          </h3>
          <p className={`text-xs font-medium ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
            {moduleSubtitle}
          </p>
        </div>

        {/* Right Controls: Chiclet Slicers & Theme Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className={`flex items-center rounded-lg p-0.5 border text-xs font-mono font-bold ${
            darkTheme ? 'bg-[#0f1f35] border-slate-700' : 'bg-white border-[#CBD5E1]'
          }`}>
            {(['ALL', 'Completed', 'In-Progress', 'Open'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusSlicer(st)}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                  statusSlicer === st
                    ? darkTheme
                      ? 'bg-sky-500 text-slate-950 font-black'
                      : 'bg-[#051C2C] text-white font-black'
                    : darkTheme
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-[#475569] hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDarkTheme(!darkTheme)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition whitespace-nowrap ${
              darkTheme
                ? 'bg-slate-800 text-sky-300 border-slate-700 hover:bg-slate-700'
                : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-50'
            }`}
          >
            {darkTheme ? 'Theme: Dark' : 'Theme: Light'}
          </button>
        </div>
      </div>

      {/* MODULE TOPPERS PODIUM STRIP (GOLD #1, SILVER #2, BRONZE #3) */}
      {moduleToppers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {moduleToppers.map((topper, idx) => {
            const isSelected = selectedOwner === topper.name;
            const rankBadge = idx === 0 ? '🥇 #1 GOLD TOPPER' : idx === 1 ? '🥈 #2 SILVER TOPPER' : '🥉 #3 BRONZE TOPPER';
            const cardColors = darkTheme
              ? idx === 0
                ? 'bg-gradient-to-r from-amber-500/20 via-[#0f1f35] to-[#0f1f35] border-amber-500/50'
                : idx === 1
                ? 'bg-gradient-to-r from-slate-400/15 via-[#0f1f35] to-[#0f1f35] border-slate-600'
                : 'bg-gradient-to-r from-orange-500/15 via-[#0f1f35] to-[#0f1f35] border-orange-500/40'
              : idx === 0
              ? 'bg-white border-[#051C2C] border-l-4 border-l-[#D97706] shadow-2xs'
              : idx === 1
              ? 'bg-white border-[#CBD5E1] border-l-4 border-l-[#005EB8] shadow-2xs'
              : 'bg-white border-[#CBD5E1] border-l-4 border-l-[#0D9488] shadow-2xs';

            return (
              <button
                key={topper.name}
                type="button"
                onClick={() => setSelectedOwner(prev => (prev === topper.name ? null : topper.name))}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${cardColors} ${
                  isSelected ? 'ring-2 ring-[#005EB8]' : ''
                }`}
              >
                <div className="min-w-0">
                  <span className={`text-xs font-mono font-black uppercase px-2 py-0.5 rounded-xs inline-block ${
                    idx === 0
                      ? 'bg-[#051C2C] text-[#FBBF24]'
                      : idx === 1
                      ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                      : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                  }`}>
                    {rankBadge}
                  </span>
                  <h4 className={`text-xs font-black truncate mt-1 ${darkTheme ? 'text-white' : 'text-[#051C2C]'}`}>
                    {topper.name}
                  </h4>
                  <span className={`text-xs font-mono block truncate ${darkTheme ? 'text-slate-400' : 'text-[#475569]'}`}>
                    Zone: {topper.dept}
                  </span>
                </div>
                <div className="text-right font-mono shrink-0 tabular-nums">
                  <span className={`text-base font-black block ${darkTheme ? 'text-sky-400' : 'text-[#005EB8]'}`}>
                    {topper.count} Logs
                  </span>
                  <span className={`text-xs font-bold block ${darkTheme ? 'text-emerald-400' : 'text-[#0D9488]'}`}>
                    {metricLabel}: {metricFormatter(topper.metricDisplay)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <SfcDrillBoardCharts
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
        handleDrillUp={handleDrillUp}
        handleDrillToLevel={handleDrillToLevel}
        setDrillLevel={setDrillLevel}
        drillModeActive={drillModeActive}
        setDrillModeActive={setDrillModeActive}
        drillChartData={drillChartData}
        categoryBreakdown={categoryBreakdown}
        selectedL3={selectedL3}
        setSelectedL3={setSelectedL3}
        handleBarClick={handleBarClick}
        activeRecordsCount={activeRecords.length}
        topGroup={topGroup}
      />
    </div>
  );
}
