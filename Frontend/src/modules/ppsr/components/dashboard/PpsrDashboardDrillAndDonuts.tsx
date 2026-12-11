import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  ReferenceLine,
  LabelList
} from 'recharts';
import { PowerBiVisualCard, SFC_PALETTE } from '../../../../dashboard/common/SfcPowerBiShared';
import { usePpsrDashboardData } from '../../hooks/usePpsrDashboardData';
import { usePpsrDashboardAnalytics } from '../../hooks/usePpsrDashboardAnalytics';

type DashboardData = ReturnType<typeof usePpsrDashboardData>;
type DashboardAnalytics = ReturnType<typeof usePpsrDashboardAnalytics>;

interface PpsrDashboardDrillAndDonutsProps {
  data: DashboardData;
  analytics: DashboardAnalytics;
}

export const PpsrDashboardDrillAndDonuts: React.FC<PpsrDashboardDrillAndDonutsProps> = ({ data, analytics }) => {
  const {
    darkTheme,
    selectedPlant,
    setSelectedPlant,
    selectedStatus,
    setSelectedStatus,
    selected6MPillar,
    setSelected6MPillar,
    drillLevel,
    setDrillLevel,
    drillModeActive,
    setDrillModeActive
  } = data;

  const {
    filteredReports,
    drillChartData,
    handleDrillBarClick,
    handleDrillUp,
    handleDrillToLevel,
    drillBreadcrumbs,
    plantDonutData,
    sixMDonutData,
    statusDonutData,
    drillPlant,
    drillStation,
    drillComponent
  } = {
    ...analytics,
    drillPlant: data.drillPlant,
    drillStation: data.drillStation,
    drillComponent: data.drillComponent
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left 7 Cols: 4-Level Interactive Drill-Down */}
      <PowerBiVisualCard
        className="lg:col-span-7"
        darkTheme={darkTheme}
        title={`3. 4-Level Hierarchical Drill-Down (${
          drillLevel === 0 ? 'By Manufacturing Plant' :
          drillLevel === 1 ? `Lines / Stations in ${drillPlant}` :
          drillLevel === 2 ? `Components at ${drillStation}` :
          `Project Leaders on ${drillComponent}`
        })`}
        badge={`DRILL LEVEL ${drillLevel + 1}/4`}
        accentColor="sky"
        drillLevel={drillLevel}
        maxDrillLevel={3}
        drillBreadcrumbs={drillBreadcrumbs}
        onDrillUp={handleDrillUp}
        onDrillToLevel={handleDrillToLevel}
        onExpandNextLevel={() => setDrillLevel(prev => Math.min(3, prev + 1))}
        drillModeActive={drillModeActive}
        onToggleDrillMode={() => setDrillModeActive(prev => !prev)}
        insightText={
          drillChartData[0]
            ? `Leading segment "${drillChartData[0].name}" accounts for ${drillChartData[0].total} 8D Reports (â‚¹${drillChartData[0].savingsLakh}L annualized savings).`
            : 'No live 8D records match active filters â€” click Reset Filters to restore full hierarchy.'
        }
        insightHighlight={`${filteredReports.length} Matching 8Ds`}
      >
        {(isExpanded) => (
          <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
            {drillChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-slate-400">
                No 8D reports available at this drill level for the active filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={drillChartData}
                  margin={{
                    top: isExpanded ? 32 : 20,
                    right: isExpanded ? 28 : 16,
                    left: isExpanded ? 4 : -12,
                    bottom: isExpanded ? 36 : 20
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={darkTheme ? '#1e293b' : '#E2E8F0'} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fill: darkTheme ? '#cbd5e1' : '#051C2C'
                    }}
                    interval={0}
                    angle={drillChartData.length > 3 ? -15 : 0}
                    textAnchor={drillChartData.length > 3 ? 'end' : 'middle'}
                    height={isExpanded ? 64 : 48}
                  />
                  <YAxis
                    yAxisId="left"
                    allowDecimals={false}
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fill: darkTheme ? '#94a3b8' : '#475569'
                    }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{
                      fontSize: isExpanded ? 13 : 10,
                      fontFamily: 'monospace',
                      fill: '#D97706'
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                          <div className="font-black text-sky-300 border-b border-slate-700 pb-1">{d.name}</div>
                          <div className="flex justify-between gap-4">
                            <span className="text-slate-300">Total 8D Reports:</span>
                            <span className="font-bold">{d.total}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-emerald-400">Closed 8Ds:</span>
                            <span className="font-bold">{d.closed}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-amber-300">Annualized Saved:</span>
                            <span className="font-bold">â‚¹{d.savingsLakh}L</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine yAxisId="right" y={80} stroke="#D97706" strokeDasharray="4 4" />
                  <Bar
                    yAxisId="left"
                    dataKey="total"
                    name="Total 8D Reports"
                    maxBarSize={isExpanded ? 100 : 54}
                    radius={[5, 5, 0, 0]}
                    cursor="pointer"
                    onClick={(d) => handleDrillBarClick(d)}
                  >
                    {drillChartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={SFC_PALETTE.categorical[index % SFC_PALETTE.categorical.length]}
                      />
                    ))}
                    <LabelList
                      dataKey="total"
                      position="top"
                      style={{
                        fill: darkTheme ? '#ffffff' : '#051C2C',
                        fontSize: isExpanded ? 15 : 11,
                        fontWeight: 900,
                        fontFamily: 'monospace'
                      }}
                    />
                  </Bar>
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulativePct"
                    name="Cumulative Pareto %"
                    stroke="#D97706"
                    strokeWidth={isExpanded ? 3.5 : 2.5}
                    dot={{ r: isExpanded ? 6 : 4, fill: '#D97706', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </PowerBiVisualCard>

      {/* Right 5 Cols: 3-Donut Cross-Filter Visual Suite */}
      <PowerBiVisualCard
        className="lg:col-span-5"
        darkTheme={darkTheme}
        title="4. Multi-Dimensional Share (Plant Â· 6M Root Cause Â· 8D Status)"
        badge="3-DONUT SUITE"
        accentColor="emerald"
        insightText="6M Ishikawa distribution reflects real non-empty causes logged across Machine, Method, Material, Man, Milieu & Measure."
        insightHighlight={`${plantDonutData.length} Active Plants`}
      >
        {(isExpanded) => (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-4 h-full">
            {/* 3-Donut Responsive Grid */}
            <div
              className={
                isExpanded
                  ? 'flex-1 min-h-[420px] grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch h-full'
                  : 'grid grid-cols-3 gap-2 items-center h-48'
              }
            >
              {/* Donut 1: Plant */}
              <div
                className={`h-full flex flex-col items-center justify-between ${
                  isExpanded
                    ? darkTheme
                      ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                      : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                    : ''
                }`}
              >
                <div className="w-full flex items-center justify-between px-1">
                  <span className={`${isExpanded ? 'text-sm' : 'text-xs'} font-mono font-black uppercase text-[#051C2C] dark:text-slate-200 mx-auto`}>
                    1. By Plant
                  </span>
                </div>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={plantDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={
                          isExpanded
                            ? ({ name, value, pct }: any) => `${name}: ${value} (${pct}%)`
                            : false
                        }
                        labelLine={isExpanded}
                        onClick={(d) => d?.name && setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                        className="cursor-pointer"
                      >
                        {plantDonutData.map(entry => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedPlant !== 'ALL' && selectedPlant !== entry.name ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} 8D Reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                    {plantDonutData.map(d => (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                        className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                          selectedPlant === d.name
                            ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                            : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate font-bold">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: d.color }} />
                          <span>{d.name}</span>
                        </span>
                        <span className="font-black">{d.value} ({d.pct}%)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Donut 2: 6M Ishikawa */}
              <div
                className={`h-full flex flex-col items-center justify-between ${
                  isExpanded
                    ? darkTheme
                      ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                      : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                    : ''
                }`}
              >
                <div className="w-full flex items-center justify-between px-1">
                  <span className={`${isExpanded ? 'text-sm' : 'text-xs'} font-mono font-black uppercase text-[#005EB8] dark:text-sky-300 mx-auto`}>
                    2. By 6M Cause
                  </span>
                </div>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sixMDonutData}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={
                          isExpanded
                            ? ({ key, value }: any) => (value > 0 ? `${key}: ${value}` : '')
                            : false
                        }
                        labelLine={isExpanded}
                        onClick={(d: any) => d?.key && setSelected6MPillar(prev => (prev === d.key ? 'ALL' : d.key))}
                        className="cursor-pointer"
                      >
                        {sixMDonutData.map(entry => (
                          <Cell
                            key={entry.key}
                            fill={entry.color}
                            opacity={selected6MPillar !== 'ALL' && selected6MPillar !== entry.key ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} Reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                    {sixMDonutData.map(pil => (
                      <button
                        key={pil.key}
                        type="button"
                        onClick={() => setSelected6MPillar(prev => (prev === pil.key ? 'ALL' : pil.key))}
                        className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                          selected6MPillar === pil.key
                            ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                            : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate font-bold">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: pil.color }} />
                          <span>{pil.key}</span>
                        </span>
                        <span className="font-black">{pil.value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Donut 3: 8D Status */}
              <div
                className={`h-full flex flex-col items-center justify-between ${
                  isExpanded
                    ? darkTheme
                      ? 'p-4 rounded-xl border border-slate-800 bg-[#081221]'
                      : 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC]'
                    : ''
                }`}
              >
                <div className="w-full flex items-center justify-between px-1">
                  <span className={`${isExpanded ? 'text-sm' : 'text-xs'} font-mono font-black uppercase text-[#0D9488] dark:text-emerald-300 mx-auto`}>
                    3. By 8D Status
                  </span>
                </div>
                <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDonutData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isExpanded ? '42%' : '45%'}
                        outerRadius={isExpanded ? '72%' : '82%'}
                        paddingAngle={2}
                        label={
                          isExpanded
                            ? ({ name, value }: any) => `${name}: ${value}`
                            : false
                        }
                        labelLine={isExpanded}
                        onClick={(d: any) => {
                          const target = d?.statusKey;
                          if (!target) return;
                          setSelectedStatus(prev => (prev === target ? 'ALL' : target));
                        }}
                        className="cursor-pointer"
                      >
                        {statusDonutData.map(entry => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedStatus !== 'ALL' && selectedStatus !== entry.statusKey ? 0.3 : 1}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any, name: any) => [`${val} Reports`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {isExpanded && (
                  <div className="w-full grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                    {statusDonutData.map(st => (
                      <button
                        key={st.name}
                        type="button"
                        onClick={() => setSelectedStatus(prev => (prev === st.statusKey ? 'ALL' : st.statusKey))}
                        className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                          selectedStatus === st.statusKey
                            ? 'bg-[#0D9488] text-white border-[#0D9488] font-black'
                            : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate font-bold">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: st.color }} />
                          <span>{st.name}</span>
                        </span>
                        <span className="font-black">{st.value}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Interactive Legend Matrix */}
            <div className={`grid grid-cols-2 sm:grid-cols-3 ${isExpanded ? 'gap-2.5 pt-3 text-xs' : 'gap-1.5 pt-2 text-xs'} border-t border-slate-200 font-mono shrink-0`}>
              {plantDonutData.map(d => (
                <button
                  key={d.name}
                  type="button"
                  onClick={() => setSelectedPlant(prev => (prev === d.name ? 'ALL' : d.name))}
                  className={`${isExpanded ? 'px-3.5 py-2.5 rounded-lg' : 'px-2 py-1 rounded'} border flex items-center justify-between cursor-pointer transition ${
                    selectedPlant === d.name
                      ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                      : darkTheme
                      ? 'bg-[#081221] text-slate-200 border-slate-800 hover:bg-slate-800'
                      : 'bg-[#F8FAFC] text-[#051C2C] border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate font-bold">
                    <span className={`${isExpanded ? 'w-3 h-3' : 'w-2 h-2'} rounded-xs shrink-0`} style={{ backgroundColor: d.color }} />
                    <span className="truncate">{d.name}</span>
                  </span>
                  <span className="font-black shrink-0">{d.value} ({d.pct}%)</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </PowerBiVisualCard>
    </div>
  );
};
