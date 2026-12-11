import React from 'react';
import { Calendar, Edit3, History, Lock, Plus, Trash2 } from 'lucide-react';
import {
  BOMItem,
  StockReportItem,
  VendorDeliverySchedule,
  VendorDeliveryScheduleChangeLog
} from '../../types';
import { isScheduleReadOnly } from '../../utils/mb52LockEngine';
import { ConsolidatedComponentRow } from './vendorScheduleModels';
import { HistoryDrawerFilter } from './HistoryDrawer';

interface VendorScheduleListTableProps {
  vendorDeliverySchedules: VendorDeliverySchedule[];
  consolidatedRows: ConsolidatedComponentRow[];
  boms: BOMItem[];
  stockList: StockReportItem[];
  openingStockDate?: string;
  deliveryScheduleChangeLogs: VendorDeliveryScheduleChangeLog[];
  effectiveCanManage: boolean;
  getUploadDate: (compCode: string) => string;
  onOpenAddSingleModal: (comp?: ConsolidatedComponentRow, existingSchedule?: VendorDeliverySchedule) => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
}

export const VendorScheduleListTable: React.FC<VendorScheduleListTableProps> = ({
  vendorDeliverySchedules,
  consolidatedRows,
  boms,
  stockList,
  openingStockDate,
  deliveryScheduleChangeLogs,
  effectiveCanManage,
  getUploadDate,
  onOpenAddSingleModal,
  onDeleteSchedule,
  onOpenHistoryDrawer
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-bold text-slate-800">
          Active Vendor Delivery Commitments ({vendorDeliverySchedules.length} total records)
        </div>
        <button
          type="button"
          onClick={() => onOpenAddSingleModal()}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-2xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Delivery Commitment</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse divide-y divide-slate-200">
          <thead>
            <tr className="bg-slate-100 text-slate-700 font-semibold text-xs">
              <th className="py-2.5 px-3">PO Number</th>
              <th className="py-2.5 px-3">Component Part No & Description</th>
              <th className="py-2.5 px-3">Vendor</th>
              <th className="py-2.5 px-3">Buyer</th>
              <th className="py-2.5 px-3">Expected Arrival Date</th>
              <th className="py-2.5 px-3 text-right">Inward Qty</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-3">Carrier / Tracking / Notes</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {vendorDeliverySchedules.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-400">
                  No vendor delivery schedules recorded yet. Click "Upload Excel / CSV Schedule" or "+ Add New Commitment".
                </td>
              </tr>
            ) : (
              vendorDeliverySchedules.map((s) => {
                const matchedBOM = boms.find((b) => b.componentCode === s.componentCode);
                const isReadOnly = isScheduleReadOnly(s, stockList, openingStockDate);
                return (
                  <tr
                    key={s.id}
                    className={`transition-colors ${isReadOnly ? 'bg-slate-50/70 text-slate-500' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      {s.poNumber || s.id}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-slate-900 text-xs">
                        {s.componentCode}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1">
                        {matchedBOM?.componentDescription || 'Component Material'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{s.vendorName}</div>
                      <div className="text-xs font-mono text-slate-400">{s.vendorCode}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 font-medium">
                      {s.buyerName}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                      <div className="flex items-center gap-1">
                        {isReadOnly ? <Lock className="w-3 h-3 text-slate-400" /> : <Calendar className="w-3 h-3 text-slate-400" />}
                        <span>{s.expectedDeliveryDate}</span>
                      </div>
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono font-bold text-xs ${isReadOnly ? 'text-slate-400' : 'text-emerald-700'}`}>
                      +{s.promisedQty.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          isReadOnly
                            ? 'bg-slate-100 text-slate-600 border border-slate-300'
                            : s.deliveryStatus === 'CONFIRMED_ON_TRACK'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : s.deliveryStatus === 'IN_TRANSIT'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : s.deliveryStatus === 'PARTIAL_PROMISE'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : s.deliveryStatus === 'CANCELLED'
                            ? 'bg-slate-100 text-slate-500 border border-slate-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isReadOnly ? 'LOCKED / READ-ONLY' : s.deliveryStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs">
                      <div>{s.carrierOrTracking || '-'}</div>
                      {s.notes && <div className="text-xs text-slate-400 italic truncate max-w-[200px]">{s.notes}</div>}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(() => {
                          const schedLogsCount = deliveryScheduleChangeLogs.filter(
                            (l) => l.poNumber === s.poNumber || l.scheduleId === s.id
                          ).length;
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                const compRow = consolidatedRows.find((c) => c.componentCode === s.componentCode);
                                onOpenHistoryDrawer({
                                  poNumber: s.poNumber,
                                  componentCode: s.componentCode,
                                  componentDescription: compRow?.componentDescription,
                                  vendorName: s.vendorName,
                                  title: `Change History: ${s.poNumber || s.id}`
                                });
                              }}
                              className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                                schedLogsCount > 0
                                  ? 'bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                                  : 'bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200'
                              }`}
                              title={`View timestamped change log for PO ${s.poNumber}`}
                            >
                              <History className="w-3 h-3 text-indigo-600" />
                              <span>History</span>
                              {schedLogsCount > 0 && (
                                <span className="px-1 py-0.2 rounded-full bg-indigo-200 text-indigo-900 font-mono text-xs font-bold">
                                  {schedLogsCount}
                                </span>
                              )}
                            </button>
                          );
                        })()}

                        {!effectiveCanManage ? (
                          <span className="text-xs text-slate-400 font-mono italic">Read-only</span>
                        ) : isReadOnly ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 border border-slate-200 rounded text-xs text-slate-400 font-medium"
                            title={`Read-Only: Delivery date (${s.expectedDeliveryDate}) is prior to MB52 upload baseline (${getUploadDate(s.componentCode)}). Historical schedules cannot be edited or removed.`}
                          >
                            <Lock className="w-3 h-3 text-slate-400" />
                            Locked
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const compRow = consolidatedRows.find((c) => c.componentCode === s.componentCode);
                                onOpenAddSingleModal(compRow, s);
                              }}
                              className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition-colors"
                              title="Edit schedule commitment"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSchedule(s.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                              title="Delete/cancel schedule"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
};
