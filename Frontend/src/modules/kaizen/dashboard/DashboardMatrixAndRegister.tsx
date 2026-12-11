import React from 'react';
import { Kaizen } from '../../../types';
import { Eye } from 'lucide-react';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';
import { cleanEmployeeName } from './dashboardHelpers';

interface DashboardMatrixAndRegisterProps {
  darkTheme: boolean;
  activeDecompDept: string;
  activeDecompArea: string;
  decompMachines: Kaizen[];
  totalSavings: number;
  deptDonutData: any[];
  setDecompDept: (v: string | null) => void;
  setDecompArea: (v: string | null) => void;
  decompAreas: any[];
  onSelectKaizen: (k: Kaizen) => void;
  deptMatrixRows: any[];
  maxDeptSavings: number;
  selectedDept: string;
  setSelectedDept: React.Dispatch<React.SetStateAction<string>>;
  filteredKaizens: Kaizen[];
}

export function DashboardMatrixAndRegister(props: DashboardMatrixAndRegisterProps) {
  const {
    darkTheme, activeDecompDept, activeDecompArea, decompMachines, totalSavings,
    deptDonutData, setDecompDept, setDecompArea, decompAreas, onSelectKaizen,
    deptMatrixRows, maxDeptSavings, selectedDept, setSelectedDept, filteredKaizens,
  } = props;

  return (
    <>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 6 Cols: Interactive Decomposition Tree */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="7. Interactive Value & Root-Cause Decomposition Tree"
            badge="DECOMPOSITION TREE"
            accentColor="indigo"
            insightText={`Tracing ${activeDecompDept} → ${activeDecompArea || 'All Areas'} (${decompMachines.length} sheets).`}
            insightHighlight={formatIndianRupeesCompact(totalSavings)}
          >
            {(isExpanded) => (
              <div className={`grid grid-cols-1 sm:grid-cols-3 ${isExpanded ? 'gap-6 text-sm flex-1 min-h-0 h-full' : 'gap-3 text-xs'} font-mono`}>
                {/* Column 1: Minifactories */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#005EB8] border-b border-slate-200`}>
                    1. Minifactory / Zone
                  </div>
                  <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                    {deptDonutData.map(d => {
                      const active = activeDecompDept === d.name;
                      return (
                        <button
                          key={d.name}
                          type="button"
                          onClick={() => {
                            setDecompDept(d.name);
                            setDecompArea(null);
                          }}
                          className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                            active
                              ? 'bg-[#051C2C] text-white border-[#051C2C] font-black shadow-2xs'
                              : darkTheme
                              ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                              : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span>{d.name}</span>
                            <span className={active ? 'text-sky-300' : 'text-[#005EB8]'}>{d.value}</span>
                          </div>
                          <div className={`${isExpanded ? 'text-xs mt-1' : 'text-xs mt-0.5'} opacity-80`}>
                            {formatIndianRupeesCompact(d.savings)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 2: Areas inside Selected Minifactory */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#0284C7] border-b border-slate-200`}>
                    2. Production Line ({activeDecompDept})
                  </div>
                  <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                    {decompAreas.map(a => {
                      const active = activeDecompArea === a.name;
                      return (
                        <button
                          key={a.name}
                          type="button"
                          onClick={() => setDecompArea(a.name)}
                          className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                            active
                              ? 'bg-[#005EB8] text-white border-[#005EB8] font-black shadow-2xs'
                              : darkTheme
                              ? 'bg-[#081221] text-slate-300 border-slate-800 hover:bg-slate-800'
                              : 'bg-[#F8FAFC] text-[#051C2C] border-[#CBD5E1] hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="truncate">{a.name}</span>
                            <span>{a.count}</span>
                          </div>
                          <div className={`${isExpanded ? 'text-xs mt-1' : 'text-xs mt-0.5'} opacity-80`}>
                            {formatIndianRupeesCompact(a.savings)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Column 3: Stations & Kaizen Sheets */}
                <div className="space-y-2 flex flex-col min-h-0">
                  <div className={`${isExpanded ? 'text-xs py-1.5' : 'text-xs pb-1'} font-black uppercase text-[#0D9488] border-b border-slate-200`}>
                    3. Station Sheets (Click to Open)
                  </div>
                  <div className={`space-y-2 ${isExpanded ? 'flex-1 overflow-y-auto' : 'max-h-56 overflow-y-auto'} pr-1`}>
                    {decompMachines.map(k => (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => onSelectKaizen(k)}
                        className={`w-full text-left ${isExpanded ? 'p-3.5 rounded-xl' : 'p-2 rounded-lg'} border transition cursor-pointer ${
                          darkTheme
                            ? 'bg-[#081221] hover:bg-slate-800 border-slate-800 text-slate-200'
                            : 'bg-white hover:bg-[#EFF6FF] border-[#CBD5E1] text-[#051C2C]'
                        }`}
                      >
                        <div className={`flex items-center justify-between ${isExpanded ? 'text-xs' : 'text-xs'} font-black`}>
                          <span className="text-[#005EB8]">{k.srNo}</span>
                          <span className="text-[#0D9488]">{formatIndianRupeesCompact(k.costSave || 0)}</span>
                        </div>
                        <div className={`${isExpanded ? 'text-sm mt-1' : 'text-xs mt-0.5'} font-bold truncate`}>{k.machine}</div>
                        <div className={`${isExpanded ? 'text-xs' : 'text-xs'} text-slate-500 truncate`}>By {cleanEmployeeName(k.ideaBy)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 6 Cols: Department × PQCDSM Cross-Tab Matrix */}
          <PowerBiVisualCard
            className="lg:col-span-6"
            darkTheme={darkTheme}
            title="8. Department × PQCDSM Impact Matrix & Savings Data Bars"
            badge="CROSS-TAB MATRIX"
            accentColor="emerald"
            insightText="Conditional heatmap highlights pillar concentration across each manufacturing unit."
            insightHighlight="6 PQCDSM Pillars"
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto'}>
                <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                  <thead>
                    <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Dept</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Sheets</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>P</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>Q</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>C</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>D</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>S</th>
                      <th className={`${isExpanded ? 'py-3.5 px-3' : 'py-2 px-1.5'} text-center`}>M</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Verified Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {deptMatrixRows.map(row => {
                      const isSelected = selectedDept === row.dept;
                      const barWidth = Math.max(8, Math.round((row.savings / maxDeptSavings) * 100));
                      return (
                        <tr
                          key={row.dept}
                          onClick={() => setSelectedDept(prev => (prev === row.dept ? 'ALL' : row.dept))}
                          className={`cursor-pointer transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] font-black'
                              : darkTheme
                              ? 'hover:bg-slate-800/60'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} font-black text-[#051C2C] dark:text-white`}>{row.dept}</td>
                          <td className={`${isExpanded ? 'py-4 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8]`}>{row.total}</td>
                          {(['p', 'q', 'c', 'd', 's', 'm'] as const).map(k => (
                            <td key={k} className={`${isExpanded ? 'py-4 px-3' : 'py-2 px-1.5'} text-center`}>
                              <span className={`inline-block ${isExpanded ? 'w-9 py-1.5 text-xs' : 'w-6 py-0.5 text-xs'} rounded-xs font-bold ${
                                row[k] >= 3
                                  ? 'bg-[#051C2C] text-white'
                                  : row[k] >= 1
                                  ? 'bg-[#EFF6FF] text-[#005EB8] border border-[#BFDBFE]'
                                  : 'text-slate-300'
                              }`}>
                                {row[k]}
                              </span>
                            </td>
                          ))}
                          <td className={`${isExpanded ? 'py-4 px-4 min-w-[200px]' : 'py-2 px-2 min-w-[130px]'} text-right`}>
                            <div className="flex items-center justify-end gap-3">
                              <div className={`${isExpanded ? 'w-32 h-3' : 'w-16 h-2'} bg-slate-200 rounded-full overflow-hidden`}>
                                <div className="h-full bg-[#0D9488]" style={{ width: `${barWidth}%` }} />
                              </div>
                              <span className="font-black text-[#0D9488] tabular-nums">
                                {formatIndianRupeesCompact(row.savings)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </PowerBiVisualCard>
        </div>

        {/* ====================================================================
            8. BOTTOM LIVE DRILL-THROUGH KAIZEN REGISTER (OPENS FULL-SCREEN SHEET)
           ==================================================================== */}
        <PowerBiVisualCard
          darkTheme={darkTheme}
          title="9. Live 2026 Kaizen Drill-Through Register (Click Any Row for Full-Screen Kaizen Sheet)"
          badge={`${filteredKaizens.length} LIVE SHEETS`}
          accentColor="indigo"
        >
          {(isExpanded) => (
            <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
              <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                <thead>
                  <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Kaizen ID</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Title &amp; Improvement Summary</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Initiator</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>Zone / Line</th>
                    <th className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>PQCDSM</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right`}>Verified Savings</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Status</th>
                    <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>Full Screen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {filteredKaizens.map(k => (
                    <tr
                      key={k.id}
                      onClick={() => onSelectKaizen(k)}
                      className={`cursor-pointer transition ${
                        darkTheme ? 'hover:bg-slate-800/60' : 'hover:bg-[#EFF6FF]/60'
                      }`}
                    >
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-black text-[#005EB8] whitespace-nowrap`}>{k.srNo}</td>
                      <td className={`${isExpanded ? 'py-3.5 px-4 max-w-2xl' : 'py-2.5 px-3 max-w-md'} font-sans font-semibold truncate`}>{k.title}</td>
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} font-bold whitespace-nowrap`}>{cleanEmployeeName(k.ideaBy)}</td>
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} whitespace-nowrap`}>
                        <span className="font-bold">{k.minifactory}</span>
                        <span className="text-slate-400"> · {k.area}</span>
                      </td>
                      <td className={isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'}>
                        <div className="flex items-center gap-1">
                          {(['p', 'q', 'c', 'd', 's', 'm'] as const).map(pKey =>
                            k.benefits?.[pKey] ? (
                              <span
                                key={pKey}
                                className={`${isExpanded ? 'px-2 py-0.5 text-xs' : 'px-1.5 py-0.2 text-xs'} rounded-xs font-black uppercase bg-[#051C2C] text-white`}
                              >
                                {pKey}
                              </span>
                            ) : null
                          )}
                        </div>
                      </td>
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-right font-black text-[#0D9488] tabular-nums whitespace-nowrap`}>
                        {formatIndianRupees(k.costSave || 0)}
                      </td>
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center whitespace-nowrap`}>
                        <span className={`px-2 py-0.5 rounded-xs ${isExpanded ? 'text-xs' : 'text-xs'} font-black uppercase ${
                          k.status === 'Approved' || k.status === 'Good Point'
                            ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                            : 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                        }`}>
                          {k.status}
                        </span>
                      </td>
                      <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2.5 px-3'} text-center`}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectKaizen(k);
                          }}
                          className={`${isExpanded ? 'px-3.5 py-1.5 text-xs' : 'px-2.5 py-1 text-xs'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold inline-flex items-center gap-1 cursor-pointer`}
                        >
                          <Eye className="w-3 h-3" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PowerBiVisualCard>
    </>
  );
}
