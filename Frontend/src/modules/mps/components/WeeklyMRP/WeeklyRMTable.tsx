import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Users,
  Building2,
  AlertCircle
} from 'lucide-react';
import { WeekDefinition, RMWeeklyRequirementSummary } from '../../types';

export function exportWeeklyRmCsv(
  filteredSummaries: RMWeeklyRequirementSummary[],
  monthWeeks: WeekDefinition[],
  selectedMonth: string
) {
  const headers = [
    'Component Code',
    'Component Description',
    'Category',
    'Buyer Name',
    'Vendor Name',
    'Vendor Code',
    'Lead Time (Days)',
    'Current Stock',
    'Safety Stock',
    ...monthWeeks.flatMap((w) => [
      `${w.weekLabel} Gross Req`,
      `${w.weekLabel} 101 Inward`,
      `${w.weekLabel} Projected Stock`,
      `${w.weekLabel} Status`
    ]),
    'Total Gross Req',
    'Total 101 Inward',
    'Overall Status'
  ];

  const rows = filteredSummaries.map((s) => {
    const weekCols = s.weeks.flatMap((w) => [
      w.grossRequirement,
      w.actualInwardReceipt,
      w.projectedStock,
      w.status
    ]);

    return [
      `"${s.componentCode}"`,
      `"${s.componentDescription}"`,
      `"${s.category}"`,
      `"${s.buyerName}"`,
      `"${s.vendorName}"`,
      `"${s.vendorCode}"`,
      s.leadTimeDays,
      s.currentStock,
      s.safetyStock,
      ...weekCols,
      s.totalGrossRequirement,
      s.totalInwardReceived,
      `"${s.overallStatus}"`
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Weekly_RM_MRP_Consolidated_${selectedMonth}.csv`;
  link.click();
}

interface WeeklyRMTableProps {
  filteredSummaries: RMWeeklyRequirementSummary[];
  monthWeeks: WeekDefinition[];
  onSelectComp: (comp: RMWeeklyRequirementSummary) => void;
}

export const WeeklyRMTable: React.FC<WeeklyRMTableProps> = ({
  filteredSummaries,
  monthWeeks,
  onSelectComp
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-semibold">
              <th className="py-3 px-3">Component Part</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Assigned Buyer & Vendor</th>
              <th className="py-3 px-3 text-right">Current Stock</th>
              <th className="py-3 px-3 text-right">Safety Stock</th>
              {monthWeeks.map((w) => (
                <th
                  key={w.id}
                  colSpan={3}
                  className="py-2 px-3 text-center border-l border-slate-200 font-bold bg-slate-100/70"
                >
                  <div className="text-slate-900 font-bold">{w.weekLabel}</div>
                  <div className="text-xs text-slate-500 font-normal lowercase">
                    {w.daysCount} Days
                  </div>
                </th>
              ))}
              <th className="py-3 px-3 text-center border-l border-slate-200">Overall Status</th>
            </tr>
            <tr className="bg-slate-100/50 border-b border-slate-200 text-slate-500 text-xs font-semibold">
              <th colSpan={5}></th>
              {monthWeeks.map((w) => (
                <React.Fragment key={w.id}>
                  <th className="py-1.5 px-2 text-right border-l border-slate-200 text-slate-700">
                    Gross Req
                  </th>
                  <th className="py-1.5 px-2 text-right text-emerald-700 font-bold">101 Inward</th>
                  <th className="py-1.5 px-2 text-right text-slate-900 font-bold">Proj Stock</th>
                </React.Fragment>
              ))}
              <th className="border-l border-slate-200"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredSummaries.length === 0 ? (
              <tr>
                <td colSpan={6 + monthWeeks.length * 3} className="py-8 text-center text-slate-400">
                  No components found matching your criteria.
                </td>
              </tr>
            ) : (
              filteredSummaries.map((s) => (
                <tr
                  key={s.componentCode}
                  className="hover:bg-slate-50 transition-colors cursor-pointer"
                  onClick={() => onSelectComp(s)}
                >
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900 font-mono text-xs flex items-center gap-1">
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded border border-slate-200">
                        {s.componentCode}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 font-medium">
                      {s.componentDescription}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                        s.category === 'PM'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {s.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900 text-xs flex items-center gap-1">
                      <Users className="w-3 h-3 text-amber-600" />
                      {s.buyerName}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      {s.vendorName} ({s.leadTimeDays}d LT)
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                    {s.currentStock.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                    {s.safetyStock.toLocaleString()}
                  </td>

                  {s.weeks.map((w) => {
                    const isShortage = w.status === 'SHORTAGE';
                    const isWarn = w.status === 'WARNING';

                    return (
                      <React.Fragment key={w.weekId}>
                        <td className="py-2.5 px-2 text-right font-mono text-slate-700 border-l border-slate-200">
                          {w.grossRequirement.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-bold text-emerald-700 bg-emerald-50/20">
                          {w.actualInwardReceipt.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-mono font-bold ${
                            isShortage
                              ? 'text-red-700 bg-red-50/60'
                              : isWarn
                              ? 'text-amber-700 bg-amber-50/40'
                              : 'text-slate-900'
                          }`}
                        >
                          {w.projectedStock.toLocaleString()}
                        </td>
                      </React.Fragment>
                    );
                  })}

                  <td className="py-2.5 px-3 text-center border-l border-slate-200">
                    {s.overallStatus === 'SHORTAGE' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-800 rounded font-bold text-xs">
                        <AlertTriangle className="w-3 h-3 text-red-600" />
                        Deficit (-{s.maxShortageQty.toLocaleString()})
                      </span>
                    )}
                    {s.overallStatus === 'WARNING' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold text-xs">
                        <AlertCircle className="w-3 h-3 text-amber-600" />
                        Low Stock
                      </span>
                    )}
                    {s.overallStatus === 'OK' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-xs">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Balanced
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
