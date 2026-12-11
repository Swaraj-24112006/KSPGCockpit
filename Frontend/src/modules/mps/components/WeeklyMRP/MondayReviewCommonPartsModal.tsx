import React from 'react';
import { Share2, X } from 'lucide-react';
import { CommonPartSummary } from './mondayReviewModels';

interface MondayReviewCommonPartsModalProps {
  isOpen: boolean;
  onClose: () => void;
  commonPartsList: CommonPartSummary[];
}

export const MondayReviewCommonPartsModal: React.FC<MondayReviewCommonPartsModalProps> = ({
  isOpen,
  onClose,
  commonPartsList
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-3xl w-full p-5 space-y-4 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-blue-700" />
            <h3 className="font-semibold text-slate-900 text-sm">
              Common Shared Parts & Stock Allocation Matrix
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600">
          When an FG plan is frozen, the required quantity of shared common components is locked and deducted from the unrestricted pool for other lines.
        </p>

        <div className="overflow-y-auto flex-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-2 px-3">Part Code & Description</th>
                <th className="py-2 px-2 text-right w-24">Total Stock</th>
                <th className="py-2 px-3">Shared Across Finished Goods</th>
                <th className="py-2 px-3">Active Frozen Reservations</th>
                <th className="py-2 px-2 text-right w-24 bg-slate-200 font-bold">Unreserved Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {commonPartsList.map((cp) => {
                const totalReserved = cp.reservations.reduce((sum, r) => sum + r.reservedQty, 0);
                const unreserved = Math.max(0, cp.totalStock - totalReserved);

                return (
                  <tr key={cp.componentCode} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-slate-900">{cp.componentCode}</div>
                      <div className="text-slate-600 text-xs">{cp.componentDescription}</div>
                    </td>

                    <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                      {cp.totalStock.toLocaleString()} {cp.uom}
                    </td>

                    <td className="py-2.5 px-3 text-xs text-slate-600">
                      <div className="space-y-0.5">
                        {cp.sharedInFGs.map((fg) => (
                          <div key={fg.fgCode} className="truncate max-w-[200px]" title={fg.fgDescription}>
                            • <span className="font-mono font-semibold">{fg.fgCode}</span> ({fg.usagePerFG} {cp.uom}/FG)
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-xs">
                      {cp.reservations.length === 0 ? (
                        <span className="text-slate-400 italic">No frozen reservations</span>
                      ) : (
                        <div className="space-y-1">
                          {cp.reservations.map((r) => (
                            <div key={r.fgCode} className="bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded text-emerald-900 font-mono">
                              {r.fgCode}: <span className="font-bold">{r.reservedQty.toLocaleString()} {cp.uom}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900 bg-slate-100/70">
                      {unreserved.toLocaleString()} {cp.uom}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
