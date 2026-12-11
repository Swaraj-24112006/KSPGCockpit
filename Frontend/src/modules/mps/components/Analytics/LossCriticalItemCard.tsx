import React from 'react';
import {
  AlertTriangle,
  Factory,
  Truck,
  User,
  Building,
  Clock,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Zap,
  PhoneCall,
  ExternalLink,
  Check,
  Package,
  Info
} from 'lucide-react';
import { ManagementCriticalLossItem } from '../../types';

interface LossCriticalItemCardProps {
  item: ManagementCriticalLossItem;
  isExpanded: boolean;
  selectedWeekNo: number;
  onToggle: () => void;
  onUpdateDecision: (compCode: string, update: Partial<ManagementCriticalLossItem>) => void;
  onNavigateToVendorSchedule?: (compCode?: string) => void;
  onNavigateToCockpitFirstFg?: (fgCode?: string) => void;
}

export const LossCriticalItemCard: React.FC<LossCriticalItemCardProps> = ({
  item,
  isExpanded,
  selectedWeekNo,
  onToggle,
  onUpdateDecision,
  onNavigateToVendorSchedule,
  onNavigateToCockpitFirstFg
}) => {
  return (
    <div
      className={`bg-white rounded-xl border transition-all shadow-sm hover:shadow-md overflow-hidden ${
        item.criticalityLevel === 'SEVEREST_IMMEDIATE_STOPPAGE'
          ? 'border-rose-300 hover:border-rose-400'
          : 'border-amber-300 hover:border-amber-400'
      }`}
    >
      <div
        onClick={onToggle}
        className="p-4 cursor-pointer hover:bg-slate-50/80 transition flex flex-col lg:flex-row lg:items-center justify-between gap-3 select-none bg-white"
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold shrink-0 ${
              item.criticalityLevel === 'SEVEREST_IMMEDIATE_STOPPAGE'
                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-slate-900 text-base">
                {item.componentCode}
              </span>
              <span className="text-sm font-semibold text-slate-800">
                {item.componentDescription}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold uppercase">
                {item.categorySubtype}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1 font-medium">
              <span className="flex items-center gap-1 text-slate-700">
                <Building className="w-3.5 h-3.5 text-blue-600" />
                Vendor: <strong className="text-slate-900">{item.vendorName}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-slate-700">
                <User className="w-3.5 h-3.5 text-amber-600" />
                Buyer: <strong className="text-slate-900">{item.buyerName}</strong>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-rose-700 font-bold">
                <Clock className="w-3.5 h-3.5" />
                Worst Stoppage: {item.worstStoppageDay}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 justify-between lg:justify-end border-t lg:border-t-0 pt-2 lg:pt-0 border-slate-200">
          <div className="text-left lg:text-right">
            <div className="text-xs uppercase font-bold text-slate-500 tracking-wider">
              Production Loss
            </div>
            <div className="text-lg font-black text-rose-700 font-mono">
              -{item.totalProductionLossFGUnits.toLocaleString()} FGs
            </div>
          </div>

          <div className="text-left lg:text-right">
            <div className="text-xs uppercase font-bold text-slate-500 tracking-wider">
              Value at Risk
            </div>
            <div className="text-lg font-black text-amber-700 font-mono">
              ₹ {(item.totalFinancialLossINR / 100000).toFixed(2)} L
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                item.decisionStatus === 'EXPEDITE_APPROVED'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : item.decisionStatus === 'PENDING_EXECUTIVE_DECISION'
                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                  : 'bg-blue-100 text-blue-800 border border-blue-300'
              }`}
            >
              {item.decisionStatus.replace(/_/g, ' ')}
            </span>

            <div className="p-1 rounded-lg text-slate-500 hover:text-slate-800">
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Column 1 */}
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 shadow-xs">
              <div className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <Package className="w-3.5 h-3.5" />
                1. Stock & Supply Equation
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Physical Stock (MB52):</span>
                  <span className="font-mono text-slate-900 font-semibold">
                    {item.currentPhysicalStock.toLocaleString()} {item.uom}
                  </span>
                </div>

                {item.reservedStock > 0 && (
                  <div className="flex justify-between text-amber-800">
                    <span>Reserved for Frozen:</span>
                    <span className="font-mono font-semibold">
                      -{item.reservedStock.toLocaleString()} {item.uom}
                    </span>
                  </div>
                )}

                <div className="flex justify-between font-semibold border-t border-slate-200 pt-1">
                  <span className="text-slate-700">Free Available Stock:</span>
                  <span className="font-mono text-slate-900 font-bold">
                    {item.availableFreeStock.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between text-emerald-700">
                  <span>PO Promised Inward:</span>
                  <span className="font-mono font-semibold">
                    +{item.scheduledDeliveriesQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between font-bold border-t border-slate-200 pt-1 text-slate-800">
                  <span>Total Available Supply:</span>
                  <span className="font-mono">
                    {item.totalAvailableSupply.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between text-slate-500">
                  <span>Weekly Gross Demand:</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {item.totalGrossRequiredQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="flex justify-between font-black text-sm border-t-2 border-rose-300 pt-1.5 text-rose-700">
                  <span>Net Shortfall / Deficit:</span>
                  <span className="font-mono">
                    -{item.netDeficitQty.toLocaleString()} {item.uom}
                  </span>
                </div>

                <div className="text-xs text-slate-500 pt-1 flex items-center justify-between">
                  <span>Stock Runout Buffer:</span>
                  <span className="font-bold text-amber-800 font-mono">
                    {item.coverageDays} Days of Production
                  </span>
                </div>
              </div>
            </div>

            {/* Column 2 */}
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 shadow-xs">
              <div className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <Truck className="w-3.5 h-3.5" />
                2. Procurement & Vendor Trace
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <div className="text-slate-500 text-xs">Primary Vendor:</div>
                  <div className="font-bold text-slate-900">
                    {item.vendorName}{' '}
                    <span className="font-mono text-slate-500 font-normal">
                      ({item.vendorCode})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <span>📍 {item.vendorCity}</span> • <span>Lead Time: {item.leadTimeDays}d</span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-1.5">
                  <div className="text-slate-500 text-xs">Category Buyer:</div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <User className="w-3 h-3 text-amber-600" />
                    {item.buyerName}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                    <span className="flex items-center gap-1 text-blue-700 font-medium">
                      <PhoneCall className="w-3 h-3" /> {item.buyerPhone}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                    <span>Active PO Delivery Commitments:</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                        item.deliveryStatusRating === 'NO_PO_ISSUED'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {item.deliveryStatusRating.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {item.activeDeliverySchedules.length === 0 ? (
                    <div className="p-2 rounded bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                      ⚠️ No vendor delivery schedule has been committed in SAP for Week{' '}
                      {selectedWeekNo}!
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {item.activeDeliverySchedules.map((s) => (
                        <div
                          key={s.id}
                          className="p-1.5 rounded bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-slate-900">
                              {s.poNumber}
                            </span>
                            <span className="text-slate-500 ml-1.5">
                              {s.expectedDeliveryDate.slice(5)}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-emerald-700">
                            +{s.promisedQty.toLocaleString()} {item.uom}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {onNavigateToVendorSchedule && (
                    <button
                      onClick={() => onNavigateToVendorSchedule(item.componentCode)}
                      className="mt-2 w-full py-1 rounded bg-slate-100 hover:bg-slate-200 text-blue-700 text-xs font-semibold flex items-center justify-center gap-1 transition border border-slate-200"
                    >
                      Open Vendor Schedule Manager
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Column 3 */}
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 shadow-xs">
              <div className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <Factory className="w-3.5 h-3.5" />
                3. Finished Goods & Line Loss
              </div>

              <div className="space-y-2 text-xs">
                {item.impactedFGs.map((fg) => (
                  <div
                    key={fg.fgCode}
                    className="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-slate-900 truncate max-w-[150px]">
                        {fg.fgDescription}
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200 text-xs font-semibold">
                        {fg.line}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>OEM Client:</span>
                      <strong className="text-slate-900">{fg.customerName}</strong>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>Gross Week Target:</span>
                      <span className="font-mono text-slate-900 font-semibold">
                        {fg.weekGrossTarget.toLocaleString()} units
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>Max Buildable (Stock+Deliv):</span>
                      <span className="font-mono text-emerald-700 font-semibold">
                        {fg.maxBuildableWithDeliveries.toLocaleString()} units
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200 pt-1 text-rose-700 font-bold">
                      <span>Production Loss:</span>
                      <span className="font-mono">
                        -{fg.productionLossUnits.toLocaleString()} units
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-amber-800 font-bold text-xs">
                      <span>Revenue at Risk:</span>
                      <span className="font-mono">
                        ₹ {(fg.financialLossINR / 100000).toFixed(2)} L
                      </span>
                    </div>

                    <div className="text-xs text-rose-800 bg-rose-50 p-1 rounded border border-rose-200 flex items-center gap-1 font-semibold">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>Line Stoppage: {fg.stoppageDayEstimate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 4 */}
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5 shadow-xs flex flex-col justify-between">
              <div className="space-y-2">
                <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  4. Root Cause & Action Sign-off
                </div>

                <div className="p-2.5 rounded bg-slate-50 border border-slate-200 space-y-1">
                  <div className="text-xs uppercase font-bold text-slate-500 flex items-center gap-1">
                    <Info className="w-3 h-3 text-blue-600" />
                    Technical Root Cause:
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {item.rootCauseDescription}
                  </p>
                </div>

                <div className="p-2.5 rounded bg-emerald-50/80 border border-emerald-200 space-y-1">
                  <div className="text-xs uppercase font-bold text-emerald-800 flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    Recommended Intervention:
                  </div>
                  <div className="text-xs font-bold text-slate-900">
                    {item.recommendedActions[0]?.title}
                  </div>
                  <p className="text-xs text-slate-700">
                    {item.recommendedActions[0]?.description}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-emerald-200 font-mono">
                    <span className="text-slate-600">
                      Expedite Cost: ₹{item.recommendedActions[0]?.costINR.toLocaleString()}
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Saves: ₹{(item.recommendedActions[0]?.financialValueSavedINR / 100000).toFixed(2)} L
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2 space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  Plant Management Decision:
                </div>

                <select
                  value={item.decisionStatus}
                  onChange={(e) =>
                    onUpdateDecision(item.componentCode, {
                      decisionStatus: e.target.value as any
                    })
                  }
                  className="w-full bg-white border border-slate-300 text-xs rounded px-2 py-1.5 text-slate-900 font-semibold focus:outline-none focus:border-blue-600 shadow-xs"
                >
                  <option value="PENDING_EXECUTIVE_DECISION">
                    ⏳ Pending Executive Decision
                  </option>
                  <option value="EXPEDITE_APPROVED">
                    ✅ Authorize Dedicated Air Freight / Hot-Shot
                  </option>
                  <option value="STOCK_REALLOCATED">
                    🔄 Reallocate Buffer Stock from Other Line
                  </option>
                  <option value="SECOND_SOURCE_ACTIVATED">
                    ⚡ Activate Fast-Track Second Source
                  </option>
                  <option value="LINE_RESCHEDULED">
                    📅 Reschedule Assembly Line to Shift 3
                  </option>
                </select>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500 text-xs">Action Owner:</span>
                    <input
                      type="text"
                      value={item.actionOwner || ''}
                      onChange={(e) =>
                        onUpdateDecision(item.componentCode, {
                          actionOwner: e.target.value
                        })
                      }
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-900 text-xs focus:outline-none focus:border-blue-600 shadow-xs"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs">Target Date:</span>
                    <input
                      type="date"
                      value={item.targetResolutionDate || ''}
                      onChange={(e) =>
                        onUpdateDecision(item.componentCode, {
                          targetResolutionDate: e.target.value
                        })
                      }
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-900 text-xs focus:outline-none focus:border-blue-600 shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 text-xs">Management Directives / Notes:</span>
                  <textarea
                    rows={2}
                    value={item.managementNotes || ''}
                    onChange={(e) =>
                      onUpdateDecision(item.componentCode, {
                        managementNotes: e.target.value
                      })
                    }
                    placeholder="Directives for supply chain & buyer..."
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-900 text-xs focus:outline-none focus:border-blue-600 resize-none shadow-xs"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold pt-0.5">
                  <span className="flex items-center gap-1">
                    <Check className="w-3 h-3" /> Auto-saved in system
                  </span>
                  {onNavigateToCockpitFirstFg && (
                    <button
                      onClick={() => onNavigateToCockpitFirstFg(item.impactedFGs[0]?.fgCode)}
                      className="text-blue-700 hover:underline flex items-center gap-1"
                    >
                      View in Monday Cockpit →
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
