import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Factory,
  History
} from 'lucide-react';
import {
  VendorRiskData,
  getHeatmapCardStyle,
  getRiskScoreColor,
  getTierBadgeStyle
} from './supplyRiskUtils';

interface SupplyRiskVendorViewProps {
  filteredVendors: VendorRiskData[];
  viewMode: 'HEATMAP_GRID' | 'TABLE' | 'COMPACT';
  activeVendorFilter?: string | null;
  onOpenDetailModal: (vendor: VendorRiskData) => void;
  onSelectVendorFilter?: (vendorNameOrCode: string | null) => void;
  onOpenHistoryDrawer?: (filter?: {
    vendorName?: string;
    componentCode?: string;
    poNumber?: string;
    title?: string;
  }) => void;
}

export const SupplyRiskVendorView: React.FC<SupplyRiskVendorViewProps> = ({
  filteredVendors,
  viewMode,
  activeVendorFilter,
  onOpenDetailModal,
  onSelectVendorFilter,
  onOpenHistoryDrawer
}) => {
  if (filteredVendors.length === 0) {
    return (
      <div className="py-8 text-center text-slate-400 bg-slate-50 border border-slate-200 rounded-lg">
        <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
        <p className="font-medium text-slate-600 text-xs">No vendors matched your filter criteria.</p>
        <p className="text-xs text-slate-400 mt-0.5">Try resetting the search or tier filter.</p>
      </div>
    );
  }

  if (viewMode === 'HEATMAP_GRID') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredVendors.map((vendor, idx) => {
          const isSelected = activeVendorFilter === vendor.vendorName || activeVendorFilter === vendor.vendorCode;
          const hasOverdue = vendor.overdueSchedulesCount > 0;
          const cardClass = getHeatmapCardStyle(vendor.riskTier, isSelected);

          return (
            <div key={vendor.vendorCode} className={cardClass}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono font-bold text-xs">
                    #{idx + 1}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getTierBadgeStyle(vendor.riskTier)}`}>
                    {vendor.riskTier}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500 font-medium">Risk Score:</span>
                  <span className={`px-1.5 py-0.2 rounded font-mono font-bold text-xs ${getRiskScoreColor(vendor.riskScore)}`}>
                    {vendor.riskScore}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5 mb-2.5">
                <h4 className="font-bold text-xs text-slate-900 leading-snug flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate" title={vendor.vendorName}>
                    {vendor.vendorName}
                  </span>
                </h4>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200 text-slate-700">
                    {vendor.vendorCode}
                  </span>
                  <span>• {vendor.buyerName.split('(')[0]}</span>
                </div>
              </div>

              <div
                className={`rounded-md p-2 mb-2.5 text-xs border ${hasOverdue
                  ? 'bg-rose-100/70 border-rose-300 text-rose-900'
                  : 'bg-emerald-100/60 border-emerald-300 text-emerald-900'
                  }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1">
                    {hasOverdue ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                    <span>
                      {hasOverdue ? `${vendor.overdueSchedulesCount} Overdue Schedule(s)` : 'All Schedules On Track'}
                    </span>
                  </span>
                  {hasOverdue && (
                    <span className="font-mono font-bold text-rose-700">
                      {vendor.totalOverdueQty.toLocaleString()} units
                    </span>
                  )}
                </div>

                {hasOverdue ? (
                  <div className="text-xs text-rose-700 mt-1 flex flex-wrap items-center gap-1">
                    <span>Max delay: <strong>+{vendor.maxDaysOverdue} days</strong></span>
                    <span>• Affected: <strong>{vendor.overdueSchedules.map((s) => s.componentCode).join(', ')}</strong></span>
                  </div>
                ) : (
                  <div className="text-xs text-emerald-700 mt-0.5">
                    {vendor.totalSchedules} total commitment(s) verified on schedule.
                  </div>
                )}
              </div>

              {vendor.impactedFGs.length > 0 && (
                <div className="mb-3 text-xs text-slate-600 bg-white/70 border border-slate-200/80 rounded p-1.5">
                  <div className="font-semibold text-slate-800 flex items-center justify-between mb-0.5 text-xs uppercase tracking-wider">
                    <span className="flex items-center gap-1">
                      <Factory className="w-3 h-3 text-slate-500" />
                      <span>Downstream FG Impact:</span>
                    </span>
                    <span>{vendor.impactedFGs.length} FG Lines</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {vendor.impactedFGs.slice(0, 3).map((fg) => (
                      <span
                        key={fg.fgCode}
                        className={`px-1 py-0.2 rounded font-mono text-xs ${fg.isFrozen
                          ? 'bg-rose-100 text-rose-900 border border-rose-300 font-bold'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        title={`${fg.fgCode}: ${fg.fgDescription} (${fg.line}) ${fg.isFrozen ? '[FROZEN PLAN]' : ''}`}
                      >
                        {fg.fgCode} {fg.isFrozen ? '🔒' : ''}
                      </span>
                    ))}
                    {vendor.impactedFGs.length > 3 && (
                      <span className="text-xs text-slate-500 font-medium">
                        +{vendor.impactedFGs.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-1.5 mt-auto">
                <button
                  type="button"
                  onClick={() => onOpenDetailModal(vendor)}
                  className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                  title="Inspect all PO lines and overdue delivery batches"
                >
                  <span>Inspect POs ({vendor.totalSchedules})</span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                </button>

                <div className="flex items-center gap-1">
                  {onSelectVendorFilter && (
                    <button
                      type="button"
                      onClick={() => onSelectVendorFilter(isSelected ? null : vendor.vendorName)}
                      className={`px-2 py-1 rounded text-xs font-bold cursor-pointer transition-all ${isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                        }`}
                      title={isSelected ? 'Clear filter from cockpit' : `Filter Monday Review Cockpit to ${vendor.vendorName}`}
                    >
                      {isSelected ? 'Filtered' : 'Filter Cockpit'}
                    </button>
                  )}

                  {onOpenHistoryDrawer && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenHistoryDrawer({
                          vendorName: vendor.vendorName,
                          title: `Change History: ${vendor.vendorName}`
                        })
                      }
                      className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded border border-slate-200 cursor-pointer transition-colors"
                      title="View revision audit trail for this vendor"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="border border-slate-200 rounded-lg overflow-x-auto shadow-2xs">
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
            <th className="py-2.5 px-3 w-10 text-center">Rank</th>
            <th className="py-2.5 px-3 min-w-[180px]">Vendor Name & Code</th>
            <th className="py-2.5 px-3 min-w-[140px]">Responsible Buyer</th>
            <th className="py-2.5 px-3 text-center w-28">Risk Tier & Score</th>
            <th className="py-2.5 px-3 text-right w-28">Overdue Schedules</th>
            <th className="py-2.5 px-3 text-right w-28">Overdue Qty</th>
            <th className="py-2.5 px-3 text-center w-24">Max Delay</th>
            <th className="py-2.5 px-3 min-w-[150px]">Downstream FG Impact</th>
            <th className="py-2.5 px-3 text-right w-44">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {filteredVendors.map((vendor, idx) => {
            const isSelected = activeVendorFilter === vendor.vendorName || activeVendorFilter === vendor.vendorCode;
            const hasOverdue = vendor.overdueSchedulesCount > 0;

            return (
              <tr
                key={vendor.vendorCode}
                className={`hover:bg-slate-50 transition-colors ${isSelected
                  ? 'bg-indigo-50/50'
                  : vendor.riskTier === 'CRITICAL'
                    ? 'bg-rose-50/20'
                    : vendor.riskTier === 'HIGH'
                      ? 'bg-orange-50/20'
                      : ''
                  }`}
              >
                <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                  #{idx + 1}
                </td>

                <td className="py-2.5 px-3">
                  <div className="font-bold text-slate-900">{vendor.vendorName}</div>
                  <div className="text-xs text-slate-500 font-mono flex items-center gap-1.5">
                    <span>{vendor.vendorCode}</span>
                    <span>• {vendor.category}</span>
                    {vendor.city && <span>• {vendor.city}</span>}
                  </div>
                </td>

                <td className="py-2.5 px-3 text-slate-700">
                  <div className="font-medium">{vendor.buyerName.split('(')[0]}</div>
                  <div className="text-xs text-slate-400">{vendor.buyerName.split('(')[1]?.replace(')', '') || ''}</div>
                </td>

                <td className="py-2.5 px-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getTierBadgeStyle(vendor.riskTier)}`}>
                      {vendor.riskTier}
                    </span>
                    <span className={`px-1.5 py-0.2 rounded font-mono text-xs font-bold ${getRiskScoreColor(vendor.riskScore)}`}>
                      Score: {vendor.riskScore}
                    </span>
                  </div>
                </td>

                <td className="py-2.5 px-3 text-right font-mono">
                  {hasOverdue ? (
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold border border-rose-300">
                      {vendor.overdueSchedulesCount} POs
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-medium">0 (All OK)</span>
                  )}
                </td>

                <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800">
                  {hasOverdue ? (
                    <span className="text-rose-700">{vendor.totalOverdueQty.toLocaleString()}</span>
                  ) : (
                    <span className="text-slate-400">-</span>
                  )}
                </td>

                <td className="py-2.5 px-3 text-center font-mono">
                  {vendor.maxDaysOverdue > 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 font-bold border border-rose-200">
                      +{vendor.maxDaysOverdue} days
                    </span>
                  ) : (
                    <span className="text-emerald-600 text-xs">On Time</span>
                  )}
                </td>

                <td className="py-2.5 px-3">
                  <div className="flex flex-wrap gap-1">
                    {vendor.impactedFGs.slice(0, 2).map((fg) => (
                      <span
                        key={fg.fgCode}
                        className={`px-1.5 py-0.2 rounded font-mono text-xs ${fg.isFrozen
                          ? 'bg-rose-100 text-rose-800 font-bold border border-rose-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        title={`${fg.fgCode}: ${fg.fgDescription}`}
                      >
                        {fg.fgCode}
                      </span>
                    ))}
                    {vendor.impactedFGs.length > 2 && (
                      <span className="text-xs text-slate-400">+{vendor.impactedFGs.length - 2} more</span>
                    )}
                  </div>
                </td>

                <td className="py-2.5 px-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenDetailModal(vendor)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Inspect POs
                    </button>

                    {onSelectVendorFilter && (
                      <button
                        type="button"
                        onClick={() => onSelectVendorFilter(isSelected ? null : vendor.vendorName)}
                        className={`px-2 py-1 rounded text-xs font-bold cursor-pointer transition-all ${isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                          }`}
                      >
                        {isSelected ? 'Filtered' : 'Filter'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
