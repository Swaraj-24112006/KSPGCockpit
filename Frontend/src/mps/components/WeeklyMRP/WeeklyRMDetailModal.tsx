import React from 'react';
import { Users, Building2 } from 'lucide-react';
import { RMWeeklyRequirementSummary } from '../../types';

interface WeeklyRMDetailModalProps {
  selectedComp: RMWeeklyRequirementSummary;
  onClose: () => void;
}

export const WeeklyRMDetailModal: React.FC<WeeklyRMDetailModalProps> = ({
  selectedComp,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 border border-slate-200 animate-in fade-in zoom-in-95 duration-150 space-y-4">
        <div className="flex items-start justify-between border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-slate-100 text-slate-900 rounded font-mono font-bold text-sm border border-slate-200">
                {selectedComp.componentCode}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  selectedComp.category === 'PM'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {selectedComp.category}
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-1">
              {selectedComp.componentDescription}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-lg"
          >
            ✕
          </button>
        </div>

        {/* Buyer and Vendor Relationship Card */}
        <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
          <div>
            <div className="font-semibold text-slate-500 mb-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-amber-600" />
              Assigned Supply Buyer:
            </div>
            <div className="font-bold text-slate-900 text-sm">
              {selectedComp.buyerName}
            </div>
          </div>

          <div>
            <div className="font-semibold text-slate-500 mb-1 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Supplier / Vendor:
            </div>
            <div className="font-bold text-slate-900 text-sm">
              {selectedComp.vendorName} ({selectedComp.vendorCode})
            </div>
            <div className="text-slate-500 mt-0.5">
              Procurement Lead Time: <strong>{selectedComp.leadTimeDays} Days</strong>
            </div>
          </div>
        </div>

        {/* Used in FGs BOM breakdown */}
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
            Parent Finished Goods (BOM Multipliers)
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {selectedComp.usedInFGs.map((fg) => (
              <div
                key={fg.fgCode}
                className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-blue-700">{fg.fgCode}</span>
                  <div className="text-xs text-slate-500">{fg.fgDescription}</div>
                </div>
                <span className="font-bold text-slate-900 font-mono">
                  {fg.usagePerFG} / unit
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly Flow Table */}
        <div>
          <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
            Weekly Requirements vs Inward Schedule
          </h4>
          <table className="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-slate-100 text-slate-600 font-semibold">
              <tr>
                <th className="p-2">Week Bucket</th>
                <th className="p-2 text-right">Gross Req</th>
                <th className="p-2 text-right">101 Inward (MB51)</th>
                <th className="p-2 text-right">Projected Stock</th>
                <th className="p-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {selectedComp.weeks.map((w) => (
                <tr key={w.weekId}>
                  <td className="p-2 font-semibold text-slate-900">{w.weekLabel}</td>
                  <td className="p-2 text-right font-mono">{w.grossRequirement.toLocaleString()}</td>
                  <td className="p-2 text-right font-mono font-bold text-emerald-700">
                    {w.actualInwardReceipt.toLocaleString()}
                  </td>
                  <td
                    className={`p-2 text-right font-mono font-bold ${
                      w.status === 'SHORTAGE' ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {w.projectedStock.toLocaleString()}
                  </td>
                  <td className="p-2 text-center">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        w.status === 'SHORTAGE'
                          ? 'bg-red-100 text-red-800'
                          : w.status === 'WARNING'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {w.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
