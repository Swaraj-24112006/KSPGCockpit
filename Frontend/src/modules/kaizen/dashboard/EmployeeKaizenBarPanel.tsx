import { Flame, TrendingUp } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupeesCompact } from '../../../utils';

interface EmployeeKaizenBarPanelProps {
  chartData: EmployeeLeaderboardItem[];
  darkMode: boolean;
  sortBy: 'total' | 'savings' | 'approved';
  sortLabel: string;
  maxChartCount: number;
  loadingKaizenId: number | null;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

export function EmployeeKaizenBarPanel({
  chartData,
  darkMode,
  sortBy,
  sortLabel,
  maxChartCount,
  loadingKaizenId,
  onSelectEmployeeKaizen,
}: EmployeeKaizenBarPanelProps) {
  const handleSelectEmployeeKaizen = onSelectEmployeeKaizen;
  return (
        <div
          className={`lg:col-span-5 rounded-3xl p-5 sm:p-6 shadow-sm border space-y-4 flex flex-col justify-between ${
            darkMode
              ? 'bg-[#052345]/90 border-sky-800/60 text-white'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div>
            <div
              className={`flex items-center justify-between border-b pb-3 ${
                darkMode ? 'border-sky-800/50' : 'border-slate-800'
              }`}
            >
              <div>
                <h3 className="text-xs font-black uppercase font-mono tracking-wider text-amber-400 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span>Contribution Volume Chart</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Top 8 contributors ranked by {sortLabel}
                </p>
              </div>
              <span
                className={`text-xs font-mono uppercase px-2 py-0.5 rounded ${
                  darkMode ? 'bg-[#031a33] text-sky-300' : 'bg-slate-800 text-slate-300'
                }`}
              >
                TOP 8
              </span>
            </div>

            {/* Horizontal Bar Chart */}
            <div className="space-y-3.5 mt-5">
              {chartData.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No employee Kaizens recorded for the current filter.
                </div>
              ) : (
                chartData.map((emp) => {
                  const metricVal =
                    sortBy === 'savings'
                      ? emp.savings
                      : sortBy === 'approved'
                      ? emp.approved
                      : emp.total;

                  const widthPct = Math.max((metricVal / maxChartCount) * 100, 4);

                  return (
                    <div
                      key={emp.name}
                      onClick={() => handleSelectEmployeeKaizen(emp)}
                      className="space-y-1 font-mono cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className="font-bold text-slate-200 flex items-center gap-1.5 truncate max-w-[180px] group-hover:text-amber-300 transition-colors"
                          title={emp.name}
                        >
                          <span className="text-xs text-amber-400 font-black">#{emp.rank}</span>
                          <span className="truncate">{emp.name}</span>
                        </span>
                        <div className="flex items-center gap-2 text-xs shrink-0">
                          {sortBy === 'savings' ? (
                            <>
                              <span className="text-emerald-400 font-bold">{formatIndianRupeesCompact(emp.savings)}</span>
                              <span className="text-slate-400">•</span>
                              <span className="text-amber-400 font-black">{emp.total} sheets</span>
                            </>
                          ) : sortBy === 'approved' ? (
                            <>
                              <span className="text-emerald-400 font-bold">{emp.approved} app</span>
                              <span className="text-slate-400">•</span>
                              <span className="text-amber-400 font-black">{emp.total} total</span>
                            </>
                          ) : (
                            <>
                              <span className="text-emerald-400 font-bold">{emp.approved} app</span>
                              <span className="text-slate-400">•</span>
                              <span className="text-amber-400 font-black">{emp.total} total</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Bar with gradient and segment breakdown */}
                      <div
                        className={`w-full h-2.5 rounded-full overflow-hidden flex ${
                          darkMode ? 'bg-[#031a33]' : 'bg-slate-800'
                        }`}
                      >
                        <div
                          className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 h-full rounded-full transition-all duration-700 shadow-xs group-hover:from-amber-400 group-hover:to-orange-400"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div
            className={`pt-3 border-t flex items-center justify-between text-xs font-mono text-slate-400 ${
              darkMode ? 'border-sky-800/50' : 'border-slate-800/80'
            }`}
          >
            <span>Bar scale based on active sort metric</span>
            <span className="text-amber-400 font-bold">
              Max:{' '}
              {sortBy === 'savings'
                ? formatIndianRupeesCompact(maxChartCount)
                : `${maxChartCount} ${sortBy === 'approved' ? 'Approved' : 'Kaizens'}`}
            </span>
          </div>
        </div>
  );
}
