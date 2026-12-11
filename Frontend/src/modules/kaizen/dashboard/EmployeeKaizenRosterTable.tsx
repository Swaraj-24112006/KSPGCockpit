import { Award, Loader2, ChevronRight, AlertCircle } from 'lucide-react';
import { EmployeeLeaderboardItem } from '../../../types';
import { formatIndianRupees, formatIndianRupeesCompact } from '../../../utils';

interface EmployeeKaizenRosterTableProps {
  employeesCount: number;
  filteredEmployees: EmployeeLeaderboardItem[];
  unassigned: { total: number; savings: number };
  darkMode: boolean;
  searchTerm: string;
  loadingKaizenId: number | null;
  canSelectKaizen: boolean;
  onSelectEmployeeKaizen: (emp: EmployeeLeaderboardItem) => void;
}

export function EmployeeKaizenRosterTable({
  employeesCount,
  filteredEmployees,
  unassigned,
  darkMode,
  searchTerm,
  loadingKaizenId,
  canSelectKaizen,
  onSelectEmployeeKaizen,
}: EmployeeKaizenRosterTableProps) {
  const handleSelectEmployeeKaizen = onSelectEmployeeKaizen;
  const onSelectKaizen = canSelectKaizen;
  const employees = { length: employeesCount };
  return (
        <div
          className={`lg:col-span-7 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4 border ${
            darkMode
              ? 'bg-[#052345]/90 border-sky-800/60 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div
            className={`flex items-center justify-between border-b pb-3 ${
              darkMode ? 'border-sky-800/50' : 'border-slate-100'
            }`}
          >
            <div>
              <h3
                className={`text-xs font-black uppercase font-mono tracking-wider flex items-center gap-1.5 ${
                  darkMode ? 'text-white' : 'text-slate-800'
                }`}
              >
                <Award className="w-4 h-4 text-indigo-400" />
                <span>Employee Registry & Audit Roster</span>
              </h3>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-sky-300/70' : 'text-slate-400'}`}>
                Showing {filteredEmployees.length} of {employees.length} contributing operators
              </p>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                darkMode ? 'bg-[#031a33] text-sky-300' : 'bg-slate-100 text-slate-500'
              }`}
            >
              ROSTER
            </span>
          </div>

          <div
            className={`overflow-x-auto max-h-[380px] overflow-y-auto divide-y ${
              darkMode ? 'divide-sky-900/40' : 'divide-slate-100'
            }`}
          >
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr
                  className={`text-xs uppercase ${
                    darkMode
                      ? 'text-sky-300/70 border-b border-sky-800/50'
                      : 'text-slate-400 border-b border-slate-100'
                  }`}
                >
                  <th className="pb-2.5 font-bold">Contributor</th>
                  <th className="pb-2.5 font-bold text-center">Department</th>
                  <th className="pb-2.5 font-bold text-center">Approved</th>
                  <th className="pb-2.5 font-bold text-center">Total</th>
                  <th className="pb-2.5 font-bold text-right">Savings (₹)</th>
                  <th className="pb-2.5 font-bold text-center w-8">Sheet</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${darkMode ? 'divide-sky-900/40' : 'divide-slate-100'}`}>
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No matching employee records found.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => {
                    const isLoadingThis = loadingKaizenId === emp.latestKaizenId;
                    return (
                      <tr
                        key={emp.name}
                        onClick={() => handleSelectEmployeeKaizen(emp)}
                        className={`cursor-pointer transition-colors ${
                          isLoadingThis ? 'opacity-70 bg-amber-500/10' : ''
                        } ${darkMode ? 'hover:bg-sky-950/60' : 'hover:bg-slate-50/80'}`}
                      >
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center space-x-2">
                            <span
                              className={`text-xs w-6 font-bold shrink-0 ${
                                emp.rank === 1
                                  ? 'text-amber-400 font-black'
                                  : emp.rank === 2
                                  ? 'text-slate-300 font-black'
                                  : emp.rank === 3
                                  ? 'text-orange-400 font-black'
                                  : darkMode
                                  ? 'text-sky-400/60'
                                  : 'text-slate-400'
                              }`}
                            >
                              #{emp.rank}
                            </span>
                            <span
                              className={`font-bold truncate max-w-[150px] ${
                                darkMode ? 'text-slate-100' : 'text-slate-800'
                              }`}
                              title={emp.name}
                            >
                              {emp.name}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 text-center px-1">
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {emp.departments.length > 0 ? (
                              emp.departments.map((dept) => (
                                <span
                                  key={dept}
                                  className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                                    darkMode
                                      ? 'bg-[#031a33] text-sky-200 border border-sky-800/60'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {dept}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-500 text-xs">—</span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 text-center font-bold text-emerald-400">
                          {emp.approved}
                        </td>

                        <td className="py-2.5 text-center font-black">
                          <span
                            className={`px-2 py-0.5 rounded text-xs ${
                              darkMode ? 'bg-sky-950/80 text-sky-300' : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {emp.total}
                          </span>
                        </td>

                        <td className="py-2.5 text-right font-bold text-emerald-400">
                          {emp.savings > 0 ? formatIndianRupeesCompact(emp.savings) : '₹0'}
                        </td>

                        <td className="py-2.5 text-center">
                          {emp.latestKaizenId && onSelectKaizen ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectEmployeeKaizen(emp);
                              }}
                              className={`p-1 rounded transition ${
                                darkMode
                                  ? 'text-sky-400 hover:text-white hover:bg-sky-800/50'
                                  : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                              }`}
                              title="View latest Kaizen sheet"
                            >
                              {isLoadingThis ? (
                                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          ) : (
                            <ChevronRight
                              className={`w-4 h-4 ${darkMode ? 'text-sky-900' : 'text-slate-300'}`}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Unassigned Footnote */}
          {unassigned.total > 0 && (
            <div
              className={`pt-3 border-t flex items-center gap-1.5 text-xs font-mono ${
                darkMode ? 'border-sky-800/40 text-sky-300/70' : 'border-slate-100 text-slate-500'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                Note: {unassigned.total} kaizen{unassigned.total > 1 ? 's' : ''} have no idea owner and are excluded from personal contributor rankings
                {unassigned.savings > 0 ? ` (representing ${formatIndianRupees(unassigned.savings)} in audited savings)` : ''}.
              </span>
            </div>
          )}
        </div>
  );
}

export function CrownIcon() {
  return (
    <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
}
