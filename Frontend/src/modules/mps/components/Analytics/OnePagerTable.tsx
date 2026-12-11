import React from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import { WeekDefinition } from '../../types';
import { ShortageTableRow } from './onePagerUtils';

interface OnePagerTableProps {
  displayedRows: ShortageTableRow[];
  horizon: 'CURRENT_WEEK' | 'EXTEND_MONTH_END';
  currentWeek: WeekDefinition;
  lastWeekInMonth: WeekDefinition;
}

export const OnePagerTable: React.FC<OnePagerTableProps> = ({
  displayedRows,
  horizon,
  currentWeek,
  lastWeekInMonth
}) => {
  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden print-card">
      {/* Scope Bar */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Critical Materials ({displayedRows.length} Items with Shortages)
        </span>
        <span className="text-xs text-slate-500 font-mono">
          {horizon === 'CURRENT_WEEK'
            ? `Horizon: ${currentWeek.startDate} to ${currentWeek.endDate} (${currentWeek.weekLabel})`
            : `Horizon: ${currentWeek.startDate} to ${lastWeekInMonth.endDate} (Weeks 2 through ${lastWeekInMonth.weekNo} - Month End)`}
        </span>
      </div>

      {displayedRows.length === 0 ? (
        <div className="p-12 text-center text-slate-500">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">No Critical Shortages Found</p>
          <p className="text-xs mt-1">
            {horizon === 'CURRENT_WEEK'
              ? 'All materials have sufficient stock or scheduled deliveries for the current week.'
              : 'All materials have sufficient coverage through month end.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 text-xs uppercase tracking-wide">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 min-w-[110px]">Part Number</th>
                <th className="py-2.5 px-3 min-w-[200px]">Description</th>
                <th className="py-2.5 px-3 min-w-[60px]">UOM</th>
                <th className="py-2.5 px-3 text-right min-w-[90px]">Free Stock</th>
                <th className="py-2.5 px-3 text-right min-w-[110px]">
                  {horizon === 'CURRENT_WEEK' ? `${currentWeek.weekLabel} Req` : 'Month-End Req'}
                </th>
                <th className="py-2.5 px-3 text-right min-w-[110px]">
                  {horizon === 'CURRENT_WEEK' ? 'Inward Sched' : 'Total Inward'}
                </th>
                <th className="py-2.5 px-3 text-right min-w-[110px] bg-rose-50 text-rose-900 font-bold">
                  {horizon === 'CURRENT_WEEK' ? 'Shortage Qty' : 'Month-End Shortage'}
                </th>
                <th className="py-2.5 px-3 min-w-[150px]">
                  {horizon === 'CURRENT_WEEK' ? 'Stoppage Day' : 'Earliest Stoppage'}
                </th>
                <th className="py-2.5 px-3 min-w-[180px]">Impacted FG & Line</th>
                <th className="py-2.5 px-3 min-w-[160px]">Vendor / Supplier</th>
                <th className="py-2.5 px-3 min-w-[140px]">Category Buyer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayedRows.map((item, index) => (
                <tr
                  key={item.componentCode}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3 px-3 text-center text-slate-400 font-mono text-xs">
                    {index + 1}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-slate-900">
                    {item.componentCode}
                  </td>
                  <td className="py-3 px-3 text-slate-800 font-medium">
                    {item.componentDescription}
                    <span className="block text-xs text-slate-400 font-normal mt-0.5">
                      {item.category} • {item.storageLocation}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-600 font-mono">
                    {item.uom}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700">
                    {item.availableFreeStock.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700">
                    {item.requirementQty.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono">
                    {item.scheduledDeliveriesQty > 0 ? (
                      <span className="text-emerald-700 font-semibold">
                        +{item.scheduledDeliveriesQty.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-rose-700 bg-rose-50/60 border-l border-r border-rose-100">
                    <div>-{item.shortageQty.toLocaleString()}</div>
                    {horizon === 'EXTEND_MONTH_END' && item.stockoutWeekLabel && (
                      <span className="text-xs font-semibold text-rose-600 block mt-0.5">
                        Hits {item.stockoutWeekLabel}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    <div className="flex items-center gap-1 font-medium text-rose-800">
                      <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span>{item.stoppageDay}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="space-y-0.5">
                      {item.impactedFGs.map((fg) => (
                        <div key={fg.fgCode} className="text-xs text-slate-800">
                          <span className="font-semibold">{fg.customerName || fg.fgCode}:</span>{' '}
                          <span className="text-slate-600">{fg.line}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-800">
                    <div className="font-medium text-xs">{item.vendorName}</div>
                    <div className="text-xs text-slate-400 font-mono">
                      {item.vendorCode} • {item.vendorCity}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-800">
                    <div className="font-medium text-xs">{item.buyerName}</div>
                    <div className="text-xs text-slate-400">
                      {item.buyerEmail}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Summary Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
        <div>
          Showing <strong className="text-slate-900">{displayedRows.length}</strong> critical shortage material(s){' '}
          {horizon === 'CURRENT_WEEK' ? 'for Current Week (Week 2)' : 'projected through Month End (Weeks 2–4)'}.
        </div>
        <div className="text-slate-500 font-mono text-xs">
          {horizon === 'CURRENT_WEEK'
            ? 'Shortage = Free Stock + Scheduled Week 2 Inwards - Week 2 Requirement'
            : 'Shortage = Free Stock + Total Month-End Inwards - Cumulative Month-End Requirement'}
        </div>
      </div>
    </div>
  );
};
