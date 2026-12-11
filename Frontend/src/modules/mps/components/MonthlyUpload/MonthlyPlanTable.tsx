import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import { MonthlyPlanItem, WeekDefinition } from '../../types';

interface MonthlyPlanTableProps {
  selectedMonth: string;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  filteredPlans: MonthlyPlanItem[];
  monthWeeks: WeekDefinition[];
  totalMonthlyDemand: number;
  weeklyConsolidatedTotals: Record<string, number>;
  canUpload: boolean;
  onEdit: (plan: MonthlyPlanItem) => void;
  onDelete: (id: string) => void;
}

export const MonthlyPlanTable: React.FC<MonthlyPlanTableProps> = ({
  selectedMonth,
  searchTerm,
  setSearchTerm,
  filteredPlans,
  monthWeeks,
  totalMonthlyDemand,
  weeklyConsolidatedTotals,
  canUpload,
  onEdit,
  onDelete
}) => (
  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div>
        <h2 className="font-bold text-slate-900 text-sm">
          Monthly FG Plan vs Prorated Weekly Consolidated Requirements
        </h2>
      </div>

      <div className="relative min-w-[240px]">
        <input
          type="text"
          placeholder="Search FG code, name, customer..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-3 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-semibold">
            <th className="py-3.5 px-4">Finished Good (Part No)</th>
            <th className="py-3.5 px-4">Customer / OEM</th>
            <th className="py-3.5 px-4 text-right bg-emerald-50/50 text-emerald-950 font-bold">
              Monthly Target
            </th>
            {monthWeeks.map((w) => {
              const totalWd = monthWeeks.reduce((sum, mw) => sum + (mw.workingDays ?? mw.daysCount), 0);
              const wDays = w.workingDays ?? w.daysCount;
              const pct = w.monthWeight !== undefined && w.monthWeight !== null
                ? w.monthWeight
                : totalWd > 0 ? Math.round((wDays / totalWd) * 1000) / 10 : 0;
              return (
                <th key={w.id} className="py-3.5 px-4 text-right font-bold text-slate-700">
                  <div>{w.weekLabel}</div>
                  <div className="text-xs text-slate-400 font-normal lowercase">
                    {wDays}d wd ({pct}%)
                  </div>
                </th>
              );
            })}
            <th className="py-3.5 px-4 text-center">UOM</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filteredPlans.length === 0 ? (
            <tr>
              <td colSpan={5 + monthWeeks.length} className="py-8 text-center text-slate-400">
                No monthly plans for {selectedMonth}. Click "Add FG Plan" or "Upload Plan CSV".
              </td>
            </tr>
          ) : (
            filteredPlans.map((plan) => (
              <tr key={plan.id} className="hover:bg-slate-50 transition-colors">
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900 font-mono text-xs flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200">
                      {plan.fgCode}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{plan.fgDescription}</div>
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-slate-700">
                  {plan.customerName || 'Standard Production'}
                </td>
                <td className="py-3 px-4 text-right font-mono font-bold text-emerald-800 bg-emerald-50/30">
                  {plan.monthlyTarget.toLocaleString()}
                </td>
                {monthWeeks.map((w) => (
                  <td key={w.id} className="py-3 px-4 text-right font-mono text-slate-800 font-semibold">
                    {(plan.weeklyBreakdown[w.id] || 0).toLocaleString()}
                  </td>
                ))}
                <td className="py-3 px-4 text-center text-xs font-medium text-slate-500">
                  {plan.uom}
                </td>
                <td className="py-3 px-4 text-right">
                  {canUpload ? (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onEdit(plan)}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                        title="Edit plan"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(plan.id)}
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
        {filteredPlans.length > 0 && (
          <tfoot>
            <tr className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-900">
              <td className="py-3.5 px-4" colSpan={2}>
                Total Consolidated Requirement
              </td>
              <td className="py-3.5 px-4 text-right font-mono text-emerald-800 bg-emerald-100/50">
                {totalMonthlyDemand.toLocaleString()}
              </td>
              {monthWeeks.map((w) => (
                <td key={w.id} className="py-3.5 px-4 text-right font-mono text-slate-900">
                  {(weeklyConsolidatedTotals[w.id] || 0).toLocaleString()}
                </td>
              ))}
              <td className="py-3.5 px-4 text-center text-xs text-slate-500">PC</td>
              <td></td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  </div>
);
