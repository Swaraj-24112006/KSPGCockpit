import React from 'react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell, PieChart, Pie, ReferenceLine, LabelList,
} from 'recharts';
import { PowerBiVisualCard, DrillBreadcrumbItem, SFC_PALETTE } from './common/SfcPowerBiShared';

interface DashboardDrillAndDonutsRowProps {
  darkTheme: boolean;
  drillLevel: number;
  drillDept: string | null;
  drillArea: string | null;
  drillMachine: string | null;
  drillBreadcrumbs: DrillBreadcrumbItem[];
  handleDrillUp: () => void;
  handleDrillToLevel: (lvl: number) => void;
  setDrillLevel: React.Dispatch<React.SetStateAction<number>>;
  drillModeActive: boolean;
  setDrillModeActive: React.Dispatch<React.SetStateAction<boolean>>;
  drillChartData: any[];
  totalCount: number;
  handleDrillBarClick: (entry: any) => void;
  deptDonutData: any[];
  pqcdsmDonutData: any[];
  statusDonutData: any[];
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  selectedPillar: string;
  setSelectedPillar: React.Dispatch<React.SetStateAction<string>>;
  selectedStatus: string;
  setSelectedStatus: React.Dispatch<React.SetStateAction<string>>;
}

export function DashboardDrillAndDonutsRow(props: DashboardDrillAndDonutsRowProps) {
  const {
    darkTheme, drillLevel, drillDept, drillArea, drillMachine,
    drillBreadcrumbs, handleDrillUp, handleDrillToLevel, setDrillLevel,
    drillModeActive, setDrillModeActive, drillChartData, totalCount,
    handleDrillBarClick, deptDonutData, pqcdsmDonutData, statusDonutData,
    selectedDept, setSelectedDept, selectedPillar, setSelectedPillar,
    selectedStatus, setSelectedStatus,
  } = props;

  return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: 4-Level Interactive Drill-Down */}
          <PowerBiVisualCard
            className="lg:col-span-7"
            darkTheme={darkTheme}
            title={`3. 4-Level Hierarchical Drill-Down (${
              drillLevel === 0 ? 'By Minifactory / Dept' :
              drillLevel === 1 ? `Lines in ${drillDept}` :
              drillLevel === 2 ? `Stations in ${drillArea}` :
              `Contributors on ${drillMachine}`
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
                ? `Leading segment "${drillChartData[0].name}" contributes ${drillChartData[0].total} Kaizens (₹${drillChartData[0].savingsLakh}L saved).`
                : 'Click Reset Filters to restore full hierarchy.'
            }
            insightHighlight={`${totalCount} Active Sheets`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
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
                      angle={drillChartData.length > 5 ? -15 : 0}
                      textAnchor={drillChartData.length > 5 ? 'end' : 'middle'}
                      height={isExpanded ? 60 : 45}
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
                              <span className="text-slate-300">Total Kaizens:</span>
                              <span className="font-bold">{d.total}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-emerald-400">Implemented:</span>
                              <span className="font-bold">{d.implemented}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-amber-300">Cost Saved:</span>
                              <span className="font-bold">₹{d.savingsLakh}L</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine yAxisId="right" y={80} stroke="#D97706" strokeDasharray="4 4" />
                    <Bar
                      yAxisId="left"
                      dataKey="total"
                      name="Total Kaizens"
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
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 5 Cols: 3-Donut Cross-Filter Visual Suite (Proportional Full-Screen Auto-Sizing) */}
          <PowerBiVisualCard
            className="lg:col-span-5"
            darkTheme={darkTheme}
            title="4. Multi-Dimensional Share (Minifactory · PQCDSM · Status)"
            badge="3-DONUT SUITE"
            accentColor="emerald"
            insightText="Balanced PQCDSM distribution across Quality, Productivity, Cost, and Safety pillars."
            insightHighlight={`${deptDonutData.length} Active Zones`}
          >
            {(isExpanded) => (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-4 h-full">
                {/* 3-Donut Responsive Grid — Scales proportionally to fill modal in full-screen */}
                <div
                  className={
                    isExpanded
                      ? 'flex-1 min-h-[420px] grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch h-full'
                      : 'grid grid-cols-3 gap-2 items-center h-48'
                  }
                >
                  {/* Donut 1: Dept */}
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
                        1. By Zone
                      </span>
                    </div>
                    <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={deptDonutData}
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
                            onClick={(d) => d?.name && setSelectedDept(prev => (prev === d.name ? 'ALL' : d.name))}
                            className="cursor-pointer"
                          >
                            {deptDonutData.map(entry => (
                              <Cell
                                key={entry.name}
                                fill={entry.color}
                                opacity={selectedDept !== 'ALL' && selectedDept !== entry.name ? 0.3 : 1}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} Kaizens`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {deptDonutData.map(d => (
                          <button
                            key={d.name}
                            type="button"
                            onClick={() => setSelectedDept(prev => (prev === d.name ? 'ALL' : d.name))}
                            className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                              selectedDept === d.name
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

                  {/* Donut 2: PQCDSM */}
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
                        2. By PQCDSM
                      </span>
                    </div>
                    <div className={`flex-1 w-full ${isExpanded ? 'min-h-[300px]' : 'min-h-[140px]'}`}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pqcdsmDonutData}
                            dataKey="value"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            innerRadius={isExpanded ? '42%' : '45%'}
                            outerRadius={isExpanded ? '72%' : '82%'}
                            paddingAngle={2}
                            label={
                              isExpanded
                                ? ({ label, value }: any) => `${label}: ${value}`
                                : false
                            }
                            labelLine={isExpanded}
                            onClick={(d: any) => d?.key && setSelectedPillar(prev => (prev === d.key ? 'ALL' : d.key))}
                            className="cursor-pointer"
                          >
                            {pqcdsmDonutData.map(entry => (
                              <Cell
                                key={entry.key}
                                fill={entry.color}
                                opacity={selectedPillar !== 'ALL' && selectedPillar !== entry.key ? 0.3 : 1}
                              />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} Sheets`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {pqcdsmDonutData.map(pil => (
                          <button
                            key={pil.key}
                            type="button"
                            onClick={() => setSelectedPillar(prev => (prev === pil.key ? 'ALL' : pil.key))}
                            className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                              selectedPillar === pil.key
                                ? 'bg-[#005EB8] text-white border-[#005EB8] font-black'
                                : 'bg-white text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate font-bold">
                              <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: pil.color }} />
                              <span>{pil.key} · {pil.label}</span>
                            </span>
                            <span className="font-black">{pil.value}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Donut 3: Status */}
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
                        3. By Status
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
                            onClick={(d) => {
                              if (!d?.name) return;
                              const target = d.name === 'Implemented' ? 'Implemented' : 'Pending';
                              setSelectedStatus(prev => (prev === target ? 'ALL' : target));
                            }}
                            className="cursor-pointer"
                          >
                            {statusDonutData.map(entry => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(val: any, name: any) => [`${val} Sheets`, name]} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    {isExpanded && (
                      <div className="w-full grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-200/70 text-xs font-mono">
                        {statusDonutData.map(st => {
                          const target = st.name === 'Implemented' ? 'Implemented' : 'Pending';
                          return (
                            <button
                              key={st.name}
                              type="button"
                              onClick={() => setSelectedStatus(prev => (prev === target ? 'ALL' : target))}
                              className={`px-2.5 py-1.5 rounded border flex items-center justify-between cursor-pointer ${
                                selectedStatus === target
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
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Interactive Legend Matrix */}
                <div className={`grid grid-cols-2 sm:grid-cols-3 ${isExpanded ? 'gap-2.5 pt-3 text-xs' : 'gap-1.5 pt-2 text-xs'} border-t border-slate-200 font-mono shrink-0`}>
                  {deptDonutData.map(d => (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => setSelectedDept(prev => (prev === d.name ? 'ALL' : d.name))}
                      className={`${isExpanded ? 'px-3.5 py-2.5 rounded-lg' : 'px-2 py-1 rounded'} border flex items-center justify-between cursor-pointer transition ${
                        selectedDept === d.name
                          ? 'bg-[#051C2C] text-white border-[#051C2C] font-black'
                          : darkTheme
                          ? 'bg-[#081221] text-slate-200 border-slate-800 hover:bg-slate-800'
                          : 'bg-[#F8FAFC] text-[#051C2C] border-[#E2E8F0] hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate font-bold">
                        <span className={`${isExpanded ? 'w-3 h-3' : 'w-2 h-2'} rounded-xs shrink-0`} style={{ backgroundColor: d.color }} />
                        <span>{d.name}</span>
                      </span>
                      <span className="font-black">{d.value} ({d.pct}%)</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </PowerBiVisualCard>
        </div>
  );
}
