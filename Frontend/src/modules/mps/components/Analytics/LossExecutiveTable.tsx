import React from 'react';
import { Layers } from 'lucide-react';
import { ManagementCriticalLossItem, WeekDefinition } from '../../types';

interface LossExecutiveTableProps {
  criticalItems: ManagementCriticalLossItem[];
  selectedWeek: WeekDefinition;
}

export const LossExecutiveTable: React.FC<LossExecutiveTableProps> = ({
  criticalItems,
  selectedWeek
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Executive Traceability Matrix: Component Deficit & Production Impact
          </h3>
        </div>
        <span className="text-xs text-slate-500 font-mono">
          Week {selectedWeek.weekNo} ({selectedWeek.startDate} to {selectedWeek.endDate})
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-xs border-b border-slate-200">
              <th className="p-3">Component / Description</th>
              <th className="p-3 text-right">Free Stock</th>
              <th className="p-3 text-right">Committed Inward</th>
              <th className="p-3 text-right">Gross Req</th>
              <th className="p-3 text-right text-rose-700">Net Deficit</th>
              <th className="p-3">Vendor / Buyer</th>
              <th className="p-3">Impacted Finished Good</th>
              <th className="p-3">OEM Client</th>
              <th className="p-3 text-right text-rose-700">Production Loss</th>
              <th className="p-3 text-right text-amber-800">Loss (₹ Lakhs)</th>
              <th className="p-3">Line Stoppage</th>
              <th className="p-3">Management Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
            {criticalItems.map((item) =>
              item.impactedFGs.map((fg, idx) => (
                <tr key={`${item.id}-${fg.fgCode}`} className="hover:bg-slate-50/80 transition">
                  {idx === 0 ? (
                    <td className="p-3 font-semibold" rowSpan={item.impactedFGs.length}>
                      <div className="font-mono text-slate-900 font-bold">{item.componentCode}</div>
                      <div className="text-slate-500 text-xs line-clamp-1">
                        {item.componentDescription}
                      </div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-xs bg-slate-100 text-slate-600 border border-slate-200">
                        {item.categorySubtype}
                      </span>
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 text-right font-mono text-slate-900" rowSpan={item.impactedFGs.length}>
                      {item.availableFreeStock.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 text-right font-mono text-emerald-700 font-semibold" rowSpan={item.impactedFGs.length}>
                      +{item.scheduledDeliveriesQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 text-right font-mono text-slate-800" rowSpan={item.impactedFGs.length}>
                      {item.totalGrossRequiredQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3 text-right font-mono font-bold text-rose-700" rowSpan={item.impactedFGs.length}>
                      -{item.netDeficitQty.toLocaleString()}
                    </td>
                  ) : null}

                  {idx === 0 ? (
                    <td className="p-3" rowSpan={item.impactedFGs.length}>
                      <div className="font-semibold text-slate-900 truncate max-w-[140px]">{item.vendorName}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[140px]">{item.buyerName}</div>
                    </td>
                  ) : null}

                  <td className="p-3">
                    <div className="font-semibold text-slate-900 truncate max-w-[160px]">{fg.fgDescription}</div>
                    <div className="text-xs font-mono text-slate-500">{fg.fgCode} • {fg.line}</div>
                  </td>

                  <td className="p-3 font-semibold text-slate-700">
                    {fg.customerName}
                  </td>

                  <td className="p-3 text-right font-mono font-bold text-rose-700">
                    -{fg.productionLossUnits.toLocaleString()} FGs
                  </td>

                  <td className="p-3 text-right font-mono font-bold text-amber-800">
                    ₹ {(fg.financialLossINR / 100000).toFixed(2)} L
                  </td>

                  <td className="p-3 text-rose-700 font-semibold text-xs">
                    {fg.stoppageDayEstimate}
                  </td>

                  {idx === 0 ? (
                    <td className="p-3" rowSpan={item.impactedFGs.length}>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-bold uppercase ${
                          item.decisionStatus === 'EXPEDITE_APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : item.decisionStatus === 'PENDING_EXECUTIVE_DECISION'
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : 'bg-blue-100 text-blue-800 border border-blue-300'
                        }`}
                      >
                        {item.decisionStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
