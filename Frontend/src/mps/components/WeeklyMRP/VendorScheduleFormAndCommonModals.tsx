import React from 'react';
import { HelpCircle, Lock, Share2, Truck, X } from 'lucide-react';
import { DeliveryCommitmentStatus, MonthlyPlanItem } from '../../types';
import { ConsolidatedComponentRow } from './vendorScheduleModels';

interface SingleScheduleFormState {
  id?: string;
  poNumber: string;
  componentCode: string;
  componentDescription: string;
  vendorCode: string;
  vendorName: string;
  buyerName: string;
  expectedDeliveryDate: string;
  weekId: string;
  promisedQty: number;
  carrierOrTracking: string;
  deliveryStatus: DeliveryCommitmentStatus;
  notes: string;
  reasonForChange: string;
}

interface VendorScheduleFormAndCommonModalsProps {
  isSingleScheduleModalOpen: boolean;
  onCloseSingleModal: () => void;
  singleScheduleForm: SingleScheduleFormState;
  setSingleScheduleForm: React.Dispatch<React.SetStateAction<SingleScheduleFormState>>;
  consolidatedRows: ConsolidatedComponentRow[];
  getUploadDate: (compCode: string) => string;
  handleSaveSingleSchedule: (e: React.FormEvent) => void;
  isCommonPartsModalOpen: boolean;
  onCloseCommonPartsModal: () => void;
  selectedCommonComp: ConsolidatedComponentRow | null;
  monthlyPlans: MonthlyPlanItem[];
  selectedMonth: string;
}

export const VendorScheduleFormAndCommonModals: React.FC<VendorScheduleFormAndCommonModalsProps> = ({
  isSingleScheduleModalOpen,
  onCloseSingleModal,
  singleScheduleForm,
  setSingleScheduleForm,
  consolidatedRows,
  getUploadDate,
  handleSaveSingleSchedule,
  isCommonPartsModalOpen,
  onCloseCommonPartsModal,
  selectedCommonComp,
  monthlyPlans,
  selectedMonth
}) => {
  return (
    <>
      {isSingleScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  {singleScheduleForm.id ? 'Edit Vendor Delivery Commitment' : 'Add New Vendor Delivery Commitment'}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCloseSingleModal}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSingleSchedule} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Component Part No:</label>
                  <select
                    value={singleScheduleForm.componentCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      const matched = consolidatedRows.find((c) => c.componentCode === code);
                      setSingleScheduleForm((prev) => ({
                        ...prev,
                        componentCode: code,
                        componentDescription: matched?.componentDescription || prev.componentDescription,
                        vendorCode: matched?.vendorCode || prev.vendorCode,
                        vendorName: matched?.vendorName || prev.vendorName,
                        buyerName: matched?.buyerName || prev.buyerName
                      }));
                    }}
                    className="w-full p-2 border border-slate-300 rounded-lg bg-white font-mono font-bold"
                  >
                    {consolidatedRows.map((c) => (
                      <option key={c.componentCode} value={c.componentCode}>
                        {c.componentCode} - {c.componentDescription.slice(0, 24)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PO / Reference #:</label>
                  <input
                    type="text"
                    value={singleScheduleForm.poNumber}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, poNumber: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vendor Name:</label>
                  <input
                    type="text"
                    value={singleScheduleForm.vendorName}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, vendorName: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Buyer:</label>
                  <input
                    type="text"
                    value={singleScheduleForm.buyerName}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, buyerName: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Delivery Date *</label>
                  <input
                    type="date"
                    min={getUploadDate(singleScheduleForm.componentCode)}
                    value={singleScheduleForm.expectedDeliveryDate}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, expectedDeliveryDate: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold"
                    required
                  />
                  <div className="text-xs text-amber-700 bg-amber-50 p-1.5 rounded border border-amber-200 mt-1 flex items-start gap-1">
                    <Lock className="w-3 h-3 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span>MB52 Baseline: <strong>{getUploadDate(singleScheduleForm.componentCode)}</strong>. Schedules can only be added for future dates on/after this date.</span>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Promised Inward Qty:</label>
                  <input
                    type="number"
                    min="1"
                    value={singleScheduleForm.promisedQty}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, promisedQty: Number(e.target.value) })}
                    className="w-full p-2 border border-slate-300 rounded-lg font-mono font-bold text-emerald-700"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Delivery Status:</label>
                  <select
                    value={singleScheduleForm.deliveryStatus}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, deliveryStatus: e.target.value as any })}
                    className="w-full p-2 border border-slate-300 rounded-lg font-semibold"
                  >
                    <option value="CONFIRMED_ON_TRACK">CONFIRMED ON TRACK</option>
                    <option value="IN_TRANSIT">IN TRANSIT</option>
                    <option value="PARTIAL_PROMISE">PARTIAL PROMISE</option>
                    <option value="DELAYED_AT_RISK">DELAYED AT RISK</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Carrier / Tracking:</label>
                  <input
                    type="text"
                    value={singleScheduleForm.carrierOrTracking}
                    onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, carrierOrTracking: e.target.value })}
                    className="w-full p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Mandatory Reason / Notes for Change Log:</label>
                <textarea
                  rows={2}
                  value={singleScheduleForm.reasonForChange}
                  onChange={(e) => setSingleScheduleForm({ ...singleScheduleForm, reasonForChange: e.target.value })}
                  placeholder="Explain reason for this commitment/date adjustment..."
                  className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onCloseSingleModal}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs cursor-pointer"
                >
                  {singleScheduleForm.id ? 'Save Commitment Changes' : '+ Add Delivery Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCommonPartsModalOpen && selectedCommonComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Common Part: {selectedCommonComp.componentCode}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedCommonComp.componentDescription}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseCommonPartsModal}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-blue-50/70 p-3 rounded-lg border border-blue-200 text-blue-900 flex items-start gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  This component is a <strong>Common / Shared Part</strong> required by{' '}
                  <strong>{selectedCommonComp.sharedInFGsCount} Finished Goods</strong>. Total demand is consolidated across all lines.
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold">
                      <th className="py-2 px-3">Finished Good (FG)</th>
                      <th className="py-2 px-3 text-center">BOM Usage / FG</th>
                      <th className="py-2 px-3 text-right">FG Monthly Plan</th>
                      <th className="py-2 px-3 text-right">Component Demand</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedCommonComp.usedInFGs.map((fg) => {
                      const fgPlan = monthlyPlans.find((p) => p.fgCode === fg.fgCode && p.month === selectedMonth);
                      const monthlyTarget = fgPlan ? fgPlan.monthlyTarget : 0;
                      const compDemand = monthlyTarget * fg.usagePerFG;
                      return (
                        <tr key={fg.fgCode} className="hover:bg-slate-50">
                          <td className="py-2 px-3">
                            <div className="font-mono font-bold text-slate-900">{fg.fgCode}</div>
                            <div className="text-xs text-slate-500">{fg.fgDescription}</div>
                          </td>
                          <td className="py-2 px-3 text-center font-mono font-semibold">
                            {fg.usagePerFG} {selectedCommonComp.uom}
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700">
                            {monthlyTarget.toLocaleString()} units
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-blue-700">
                            {compDemand.toLocaleString()} {selectedCommonComp.uom}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-end">
              <button
                type="button"
                onClick={onCloseCommonPartsModal}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
