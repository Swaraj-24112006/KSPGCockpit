import React from 'react';
import { History, Lock, Truck, X } from 'lucide-react';
import { StockReportItem, VendorDeliverySchedule } from '../../types';
import { getLineItemMB52UploadDate } from '../../utils/mb52LockEngine';
import { HistoryDrawerFilter } from './HistoryDrawer';
import { DeliveryFormData } from './mondayReviewModels';

interface MondayReviewDeliveryModalProps {
  isDeliveryModalOpen: boolean;
  setIsDeliveryModalOpen: (open: boolean) => void;
  editingScheduleId: string | null;
  deliveryFormData: DeliveryFormData;
  setDeliveryFormData: React.Dispatch<React.SetStateAction<DeliveryFormData>>;
  vendorDeliverySchedules: VendorDeliverySchedule[];
  stockList: StockReportItem[];
  handleOpenHistoryDrawer: (filter?: HistoryDrawerFilter) => void;
  handleSaveDeliverySchedule: (e: React.FormEvent) => void;
  handleCancelDeliveryScheduleInModal: () => void;
}

export const MondayReviewDeliveryModal: React.FC<MondayReviewDeliveryModalProps> = ({
  isDeliveryModalOpen,
  setIsDeliveryModalOpen,
  editingScheduleId,
  deliveryFormData,
  setDeliveryFormData,
  vendorDeliverySchedules,
  stockList,
  handleOpenHistoryDrawer,
  handleSaveDeliverySchedule,
  handleCancelDeliveryScheduleInModal
}) => {
  if (!isDeliveryModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-blue-600" />
            <h3 className="font-semibold text-slate-900 text-sm">
              {editingScheduleId ? 'Reschedule / Update Delivery Commitment' : 'Add Vendor Inward Commitment'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleOpenHistoryDrawer({
                  poNumber: editingScheduleId
                    ? vendorDeliverySchedules.find((s) => s.id === editingScheduleId)?.poNumber
                    : undefined,
                  componentCode: deliveryFormData.componentCode,
                  componentDescription: deliveryFormData.componentDescription,
                  vendorName: deliveryFormData.vendorName,
                  title: `History: ${deliveryFormData.componentCode}`
                })
              }
              className="px-2 py-1 text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded flex items-center gap-1 cursor-pointer transition-colors"
              title="View modification history for this component / PO"
            >
              <History className="w-3 h-3 text-indigo-600" />
              <span>View History</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDeliveryModalOpen(false)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveDeliverySchedule} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Component Code</label>
              <input
                type="text"
                value={deliveryFormData.componentCode}
                readOnly
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800 font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Vendor Name (Multi-Vendor)</label>
              <input
                type="text"
                value={deliveryFormData.vendorName}
                onChange={(e) => setDeliveryFormData({ ...deliveryFormData, vendorName: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:ring-1 focus:ring-slate-400"
                placeholder="e.g. SteelTech Solutions Ltd / Apex Metals"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Component Description</label>
              <input
                type="text"
                value={deliveryFormData.componentDescription}
                readOnly
                className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-700 truncate"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Category Buyer Name</label>
              <input
                type="text"
                value={deliveryFormData.buyerName}
                onChange={(e) => setDeliveryFormData({ ...deliveryFormData, buyerName: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:ring-1 focus:ring-slate-400"
                placeholder="e.g. Amit Kumar / R. Deshmukh"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Promised Quantity (Pcs)</label>
              <input
                type="number"
                value={deliveryFormData.promisedQty}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, promisedQty: Number(e.target.value) })
                }
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono text-slate-900 font-bold bg-white focus:ring-1 focus:ring-slate-400"
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-600 font-medium">Expected Arrival Date</label>
                <span className="text-xs text-amber-700 font-medium flex items-center gap-0.5">
                  <Lock className="w-2.5 h-2.5" /> ≥ {getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList)}
                </span>
              </div>
              <input
                type="date"
                min={getLineItemMB52UploadDate(deliveryFormData.componentCode, stockList)}
                value={deliveryFormData.expectedDeliveryDate}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, expectedDeliveryDate: e.target.value })
                }
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono text-slate-900 font-semibold bg-white focus:ring-1 focus:ring-slate-400"
                required
              />
              <p className="text-xs text-slate-500 mt-0.5">
                Buyer can add schedules for dates on or after MB52 upload date only.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Delivery Status</label>
              <select
                value={deliveryFormData.deliveryStatus}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, deliveryStatus: e.target.value as any })
                }
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white text-slate-800 font-medium focus:ring-1 focus:ring-slate-400"
              >
                <option value="CONFIRMED_ON_TRACK">Confirmed On Track</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="PARTIAL_PROMISE">Partial Promise</option>
                <option value="DELAYED_AT_RISK">Delayed At Risk</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Carrier / Tracking</label>
              <input
                type="text"
                value={deliveryFormData.carrierOrTracking}
                onChange={(e) =>
                  setDeliveryFormData({ ...deliveryFormData, carrierOrTracking: e.target.value })
                }
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:ring-1 focus:ring-slate-400"
                placeholder="e.g. Bluedart Air / Direct Truck"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-medium mb-1">Planner / Author Name</label>
            <input
              type="text"
              value={deliveryFormData.plannerName}
              onChange={(e) => setDeliveryFormData({ ...deliveryFormData, plannerName: e.target.value })}
              className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:ring-1 focus:ring-slate-400"
              required
            />
          </div>

          {/* Mandatory Reason for Change with Audit Log */}
          <div className="bg-amber-50/70 p-2.5 rounded border border-amber-200">
            <label className="block text-amber-950 font-bold mb-1">
              Reason for Schedule Change / Vendor Commitment Note:
            </label>
            <textarea
              rows={2}
              value={deliveryFormData.reasonForChange}
              onChange={(e) =>
                setDeliveryFormData({ ...deliveryFormData, reasonForChange: e.target.value })
              }
              className="w-full bg-white border border-amber-300 rounded p-2 text-slate-800 focus:outline-hidden text-xs"
              placeholder="Specify reason for reschedule (e.g. Supplier expedited batch via air express; Tier-2 raw material delay...)"
              required
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5 text-xs">
              <button
                type="button"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Supplier expedited batch via air express to prevent line stoppage.'
                  })
                }
                className="px-2 py-0.5 bg-amber-100/90 hover:bg-amber-200 text-amber-900 rounded font-medium cursor-pointer"
              >
                ⚡ Expedited via Air
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Vendor rescheduled arrival due to Tier-2 raw material shortage.'
                  })
                }
                className="px-2 py-0.5 bg-amber-100/90 hover:bg-amber-200 text-amber-900 rounded font-medium cursor-pointer"
              >
                ⚠️ Tier-2 Delay
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Customer pulled in delivery date for urgent dispatch.'
                  })
                }
                className="px-2 py-0.5 bg-amber-100/90 hover:bg-amber-200 text-amber-900 rounded font-medium cursor-pointer"
              >
                📦 Customer Pull-in
              </button>
              <button
                type="button"
                onClick={() =>
                  setDeliveryFormData({
                    ...deliveryFormData,
                    reasonForChange: 'Truck breakdown on highway, delivery delayed by 24 hours.'
                  })
                }
                className="px-2 py-0.5 bg-amber-100/90 hover:bg-amber-200 text-amber-900 rounded font-medium cursor-pointer"
              >
                🚛 Transit Delay
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div>
              {editingScheduleId && (
                <button
                  type="button"
                  onClick={handleCancelDeliveryScheduleInModal}
                  className="px-3 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 rounded font-medium transition-colors cursor-pointer"
                  title="Cancel this delivery commitment (sets promised qty to 0 and marks Cancelled in Audit Log)"
                >
                  Cancel Schedule (0 pcs)
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDeliveryModalOpen(false)}
                className="px-3 py-1.5 text-slate-600 hover:text-slate-800 font-medium cursor-pointer"
              >
                Discard
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded font-medium bg-slate-900 text-white hover:bg-slate-800 shadow-2xs transition-colors cursor-pointer"
              >
                Save & Log Change
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
