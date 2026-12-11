import React from 'react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, LabelList,
} from 'recharts';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';
import { PowerBiVisualCard } from './common/SfcPowerBiShared';

interface DashboardEmployeeRowProps {
  darkTheme: boolean;
  employeeLeaderboard: any[];
  selectedEmployee: string;
  setSelectedEmployee: React.Dispatch<React.SetStateAction<string>>;
  setInspectEmployeeModal: (v: string | null) => void;
}

export function DashboardEmployeeRow(props: DashboardEmployeeRowProps) {
  const {
    darkTheme, employeeLeaderboard, selectedEmployee, setSelectedEmployee, setInspectEmployeeModal,
  } = props;

  return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Employee-wise Stacked Bar + Cost Savings Line */}
          <PowerBiVisualCard
            className="lg:col-span-7"
            darkTheme={darkTheme}
            title="5. Employee-Wise Kaizen Toppers & Cost Savings Leaderboard"
            badge="EMPLOYEE TOPPERS"
            accentColor="indigo"
            insightText={
              employeeLeaderboard[0]
                ? `#1 Plant Topper ${employeeLeaderboard[0].name} leads with ${employeeLeaderboard[0].total} Kaizens and ${formatIndianRupeesCompact(employeeLeaderboard[0].savings)} savings.`
                : 'Employee ranking active.'
            }
            insightHighlight={`${employeeLeaderboard.length} Contributors`}
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-[540px] h-full w-full' : 'h-72 w-full'}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={employeeLeaderboard.slice(0, isExpanded ? 15 : 10)}
                    margin={{
                      top: isExpanded ? 32 : 20,
                      right: isExpanded ? 28 : 16,
                      left: isExpanded ? 4 : -12,
                      bottom: isExpanded ? 45 : 30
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
                      angle={-20}
                      textAnchor="end"
                      height={isExpanded ? 68 : 52}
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
                      tickFormatter={(v) => `₹${v}L`}
                      tick={{
                        fontSize: isExpanded ? 13 : 10,
                        fontFamily: 'monospace',
                        fill: '#0D9488'
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#051C2C] text-white p-3.5 rounded-xl border border-slate-700 shadow-xl text-xs font-mono space-y-1">
                            <div className="font-black text-amber-300 border-b border-slate-700 pb-1">
                              Rank #{d.rank} · {d.name} ({d.dept})
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-300">Total Kaizens:</span>
                              <span className="font-bold">{d.total}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-sky-300">Implemented:</span>
                              <span className="font-bold">{d.implemented}</span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-emerald-400">Verified Savings:</span>
                              <span className="font-bold">{formatIndianRupees(d.savings)}</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="implemented"
                      stackId="emp"
                      name="Implemented"
                      fill="#051C2C"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[0, 0, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedEmployee(prev => (prev === d.name ? 'ALL' : d.name))}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="pending"
                      stackId="emp"
                      name="Under Review"
                      fill="#0284C7"
                      maxBarSize={isExpanded ? 90 : 48}
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={(d) => d?.name && setSelectedEmployee(prev => (prev === d.name ? 'ALL' : d.name))}
                    >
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
                      dataKey="savingsLakh"
                      name="Savings (₹ Lakh)"
                      stroke="#0D9488"
                      strokeWidth={isExpanded ? 3.5 : 2.5}
                      dot={{ r: isExpanded ? 6 : 4, fill: '#0D9488', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </PowerBiVisualCard>

          {/* Right 5 Cols: Employee Toppers Matrix Table with In-Cell Data Bars & Full-Screen Dossier Trigger */}
          <PowerBiVisualCard
            className="lg:col-span-5"
            darkTheme={darkTheme}
            title="6. Employee Toppers Ranking Register"
            badge="RANKED REGISTER"
            accentColor="amber"
            insightText="Click 'Dossier' on any operator row to inspect all their submitted Kaizen sheets in full screen."
            insightHighlight="Top 10 Ranked"
          >
            {(isExpanded) => (
              <div className={isExpanded ? 'flex-1 min-h-0 overflow-auto h-full' : 'overflow-x-auto max-h-72'}>
                <table className={`w-full text-left border-collapse font-mono ${isExpanded ? 'text-sm' : 'text-xs'}`}>
                  <thead>
                    <tr className={`border-b ${isExpanded ? 'text-xs' : 'text-xs'} uppercase ${darkTheme ? 'border-slate-800 text-slate-400' : 'border-[#CBD5E1] text-[#475569] bg-[#F8FAFC]'}`}>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Rank</th>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Employee</th>
                      <th className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>Zone</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Kaizens</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right`}>Cost Saved</th>
                      <th className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60">
                    {employeeLeaderboard.map((emp) => {
                      const isSelected = selectedEmployee === emp.name;
                      return (
                        <tr
                          key={emp.name}
                          className={`transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] font-black'
                              : darkTheme
                              ? 'hover:bg-slate-800/60'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-black`}>
                            {emp.rank === 1 ? '🥇 #1' : emp.rank === 2 ? '🥈 #2' : emp.rank === 3 ? '🥉 #3' : `#${emp.rank}`}
                          </td>
                          <td
                            onClick={() => setSelectedEmployee(prev => (prev === emp.name ? 'ALL' : emp.name))}
                            className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} font-bold cursor-pointer hover:underline text-[#051C2C] dark:text-white`}
                          >
                            {emp.name}
                          </td>
                          <td className={isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'}>
                            <span className={`${isExpanded ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-xs'} rounded-xs font-bold bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]`}>
                              {emp.dept}
                            </span>
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#005EB8] tabular-nums`}>
                            {emp.total} <span className={`${isExpanded ? 'text-xs' : 'text-xs'} text-slate-400`}>({emp.implemented}✓)</span>
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-right font-black text-[#0D9488] tabular-nums`}>
                            {formatIndianRupeesCompact(emp.savings)}
                          </td>
                          <td className={`${isExpanded ? 'py-3.5 px-4' : 'py-2 px-2'} text-center`}>
                            <button
                              type="button"
                              onClick={() => setInspectEmployeeModal(emp.name)}
                              className={`${isExpanded ? 'px-3.5 py-1.5 text-xs' : 'px-2 py-0.5 text-xs'} rounded bg-[#051C2C] hover:bg-[#005EB8] text-white font-bold cursor-pointer transition`}
                            >
                              Dossier
                            </button>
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
  );
}
