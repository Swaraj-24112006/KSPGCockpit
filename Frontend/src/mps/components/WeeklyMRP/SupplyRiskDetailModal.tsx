import React from 'react';
import {
  AlertTriangle,
  Flame,
  History,
  ShieldAlert,
  X
} from 'lucide-react';
import { VendorDeliverySchedule } from '../../types';
import { VendorRiskData, getTierBadgeStyle } from './supplyRiskUtils';

interface SupplyRiskDetailModalProps {
  vendor: VendorRiskData;
  onClose: () => void;
  onOpenDeliveryModal?: (componentCode: string, schedule?: VendorDeliverySchedule) => void;
  onOpenHistoryDrawer?: (filter?: {
    vendorName?: string;
    componentCode?: string;
    poNumber?: string;
    title?: string;
  }) => void;
  onOpenActionModal?: (vendorName: string, componentCode?: string) => void;
  onSelectVendorFilter?: (vendorNameOrCode: string | null) => void;
}

export const SupplyRiskDetailModal: React.FC<SupplyRiskDetailModalProps> = ({
  vendor,
  onClose,
  onOpenDeliveryModal,
  onOpenHistoryDrawer,
  onOpenActionModal,
  onSelectVendorFilter
}) => {
  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-3xl w-full p-5 space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600 border border-rose-200">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">{vendor.vendorName}</h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-bold">
                  {vendor.vendorCode}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getTierBadgeStyle(vendor.riskTier)}`}>
                  {vendor.riskTier} RISK
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Buyer: <strong className="text-slate-700">{vendor.buyerName}</strong> • {vendor.totalSchedules} Total Delivery Commitment(s) • Risk Score: {vendor.riskScore}/100
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-900">
          <div className="font-semibold mb-1 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Primary Risk Factors & Bottlenecks:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            {vendor.riskReasons.map((reason, i) => (
              <li key={i}>{reason}</li>
            ))}
          </ul>
        </div>

        <div className="overflow-y-auto flex-1 space-y-2">
          <h4 className="font-bold text-xs text-slate-800">
            Delivery Commitments & PO Schedule Status ({vendor.allSchedules.length} lines)
          </h4>

          {vendor.allSchedules.length === 0 ? (
            <div className="py-6 text-center text-slate-400 bg-slate-50 rounded border border-slate-200">
              No delivery commitments logged for this vendor yet.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-semibold">
                    <th className="py-2 px-2.5">PO Number</th>
                    <th className="py-2 px-2.5">Component</th>
                    <th className="py-2 px-2.5 text-right">Promised Qty</th>
                    <th className="py-2 px-2.5 text-center">Expected Date</th>
                    <th className="py-2 px-2.5 text-center">Status</th>
                    <th className="py-2 px-2.5">Carrier / Notes</th>
                    <th className="py-2 px-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {vendor.allSchedules.map((s) => {
                    const isOverdue =
                      s.deliveryStatus === 'DELAYED_AT_RISK' ||
                      s.deliveryStatus === 'CANCELLED' ||
                      s.deliveryStatus === 'CRITICAL_NO_PO' ||
                      s.delayDays > 0;

                    return (
                      <tr
                        key={s.id}
                        className={`hover:bg-slate-50 ${isOverdue ? 'bg-rose-50/40' : ''}`}
                      >
                        <td className="py-2 px-2.5 font-mono font-bold text-slate-900">{s.poNumber}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-mono font-semibold text-slate-800">{s.componentCode}</div>
                          <div className="text-xs text-slate-500 truncate max-w-[150px]">{s.componentDescription}</div>
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-slate-900">
                          {s.promisedQty.toLocaleString()}
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono">
                          <div className={isOverdue ? 'text-rose-700 font-bold' : 'text-slate-700'}>
                            {s.expectedDeliveryDate}
                          </div>
                          {isOverdue && s.delayDays > 0 && (
                            <div className="text-xs text-rose-600 font-semibold">+{s.delayDays} days late</div>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${s.deliveryStatus === 'CONFIRMED_ON_TRACK'
                              ? 'bg-emerald-100 text-emerald-800'
                              : s.deliveryStatus === 'IN_TRANSIT'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-rose-100 text-rose-800 font-bold'
                              }`}
                          >
                            {s.deliveryStatus.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-slate-600 text-xs">
                          {s.carrierOrTracking && <div className="font-medium text-slate-800">{s.carrierOrTracking}</div>}
                          {s.notes && <div className="text-slate-500 text-xs italic">{s.notes}</div>}
                        </td>
                        <td className="py-2 px-2.5 text-right">
                          {onOpenDeliveryModal && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenDeliveryModal(s.componentCode, s);
                              }}
                              className="px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded text-xs font-semibold cursor-pointer"
                            >
                              Reschedule
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onOpenHistoryDrawer && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHistoryDrawer({
                    vendorName: vendor.vendorName,
                    title: `Change History: ${vendor.vendorName}`
                  });
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Change History</span>
              </button>
            )}

            {onOpenActionModal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenActionModal(vendor.vendorName);
                }}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Escalate Vendor Issue</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSelectVendorFilter && (
              <button
                type="button"
                onClick={() => {
                  onSelectVendorFilter(vendor.vendorName);
                  onClose();
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold cursor-pointer shadow-2xs"
              >
                Filter Cockpit by this Vendor
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
