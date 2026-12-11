import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { WeekDefinition } from '../../types';

interface WeekDefinitionTableProps {
  selectedMonth: string;
  currentMonthWeeks: WeekDefinition[];
  canManage: boolean;
  onEdit: (week: WeekDefinition) => void;
  onDelete: (id: string) => void;
}

export const WeekDefinitionTable: React.FC<WeekDefinitionTableProps> = ({
  selectedMonth,
  currentMonthWeeks,
  canManage,
  onEdit,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="p-4 border-b border-slate-200 flex items-center justify-between">
      <h2 className="font-bold text-slate-900 text-sm">
        Defined Week Buckets for {selectedMonth}
      </h2>
      <span className="text-xs font-semibold text-slate-500">
        {currentMonthWeeks.length} active buckets
      </span>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
            <th className="py-3.5 px-4">Week No</th>
            <th className="py-3.5 px-4">Week Label & Range</th>
            <th className="py-3.5 px-4">Start Date</th>
            <th className="py-3.5 px-4">End Date</th>
            <th className="py-3.5 px-4 text-center">Days Count</th>
            <th className="py-3.5 px-4 text-center">% Month Weight</th>
            <th className="py-3.5 px-4 text-center">Working Days</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {currentMonthWeeks.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-8 text-center text-slate-400">
                No week definitions configured for {selectedMonth}. Click "Auto-Apply Month Pattern" or "Add Custom Week".
              </td>
            </tr>
          ) : (
            currentMonthWeeks.map((week) => {
              const totalWorkingDaysInMonth = currentMonthWeeks.reduce(
                (sum, w) => sum + (w.workingDays ?? w.daysCount),
                0
              );
              const weightPct =
                week.monthWeight !== undefined && week.monthWeight !== null
                  ? week.monthWeight
                  : totalWorkingDaysInMonth > 0
                    ? Math.round(((week.workingDays ?? week.daysCount) / totalWorkingDaysInMonth) * 1000) / 10
                    : 0;

              return (
                <tr key={week.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-800 font-mono text-xs flex items-center justify-center font-bold">
                      W{week.weekNo}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {week.weekLabel}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 text-xs">
                    {week.startDate}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 text-xs">
                    {week.endDate}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-900 font-mono">
                      {week.daysCount} Days
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2 rounded-full"
                          style={{ width: `${weightPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-600">
                        {weightPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-medium text-slate-600">
                    {week.workingDays || week.daysCount}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!canManage ? (
                        <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                      ) : (
                        <>
                          <button
                            onClick={() => onEdit(week)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                            title="Edit Week"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDelete(week.id)}
                            className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Delete Week"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
