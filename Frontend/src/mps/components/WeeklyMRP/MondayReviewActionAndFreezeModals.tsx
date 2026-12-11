import React from 'react';
import { Lock, MessageSquare, Unlock, X } from 'lucide-react';
import { ActionFormData, FreezeTargetFG } from './mondayReviewModels';

interface MondayReviewActionAndFreezeModalsProps {
  isActionModalOpen: boolean;
  setIsActionModalOpen: (open: boolean) => void;
  actionFormData: ActionFormData;
  setActionFormData: React.Dispatch<React.SetStateAction<ActionFormData>>;
  handleSaveAction: (e: React.FormEvent) => void;
  isFreezeModalOpen: boolean;
  setIsFreezeModalOpen: (open: boolean) => void;
  freezeTargetFG: FreezeTargetFG | null;
  freezePlannerName: string;
  setFreezePlannerName: (val: string) => void;
  freezeNotes: string;
  setFreezeNotes: (val: string) => void;
  handleConfirmFreeze: () => void;
}

export const MondayReviewActionAndFreezeModals: React.FC<MondayReviewActionAndFreezeModalsProps> = ({
  isActionModalOpen,
  setIsActionModalOpen,
  actionFormData,
  setActionFormData,
  handleSaveAction,
  isFreezeModalOpen,
  setIsFreezeModalOpen,
  freezeTargetFG,
  freezePlannerName,
  setFreezePlannerName,
  freezeNotes,
  setFreezeNotes,
  handleConfirmFreeze
}) => {
  return (
    <>
      {/* MODAL: Discuss & Log Action / Escalation */}
      {isActionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-slate-700" />
                <h3 className="font-semibold text-slate-900 text-sm">
                  Record Monday Review Action & Escalation
                </h3>
              </div>
              <button
                onClick={() => setIsActionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAction} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">FG Part Number</label>
                  <input
                    type="text"
                    value={actionFormData.fgCode}
                    readOnly
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Component Code</label>
                  <input
                    type="text"
                    value={actionFormData.componentCode || 'All FG Line Components'}
                    readOnly
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Issue Type</label>
                <select
                  value={actionFormData.issueType}
                  onChange={(e) =>
                    setActionFormData({ ...actionFormData, issueType: e.target.value as any })
                  }
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-800 font-medium"
                >
                  <option value="RM_SHORTAGE">Raw Material / Component Shortage</option>
                  <option value="BACKLOG_RECOVERY">Prior Week Backlog Recovery</option>
                  <option value="VENDOR_DELAY">Vendor Dispatch Delay / Logistics</option>
                  <option value="CAPACITY_LINE_SPEED">Assembly Line Speed & Capacity</option>
                  <option value="QUALITY_HOLD">Supplier Quality Hold / Inspection</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Production Impact Summary</label>
                <input
                  type="text"
                  value={actionFormData.impactSummary}
                  onChange={(e) => setActionFormData({ ...actionFormData, impactSummary: e.target.value })}
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Agreed Recovery Action</label>
                <textarea
                  rows={2}
                  value={actionFormData.agreedAction}
                  onChange={(e) => setActionFormData({ ...actionFormData, agreedAction: e.target.value })}
                  className="w-full border border-slate-200 rounded p-2 text-slate-800 focus:outline-hidden"
                  placeholder="Specify action agreed during Monday review..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Assigned Owner (Buyer / Planner)</label>
                  <input
                    type="text"
                    value={actionFormData.assignedOwner}
                    onChange={(e) => setActionFormData({ ...actionFormData, assignedOwner: e.target.value })}
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Target Resolution Date</label>
                  <input
                    type="date"
                    value={actionFormData.targetResolutionDate}
                    onChange={(e) =>
                      setActionFormData({ ...actionFormData, targetResolutionDate: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 font-mono text-slate-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Action Status / Escalation</label>
                  <select
                    value={actionFormData.status}
                    onChange={(e) =>
                      setActionFormData({ ...actionFormData, status: e.target.value as any })
                    }
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-800 font-medium"
                  >
                    <option value="AMICABLE_SOLUTION_AGREED">Amicable Solution Agreed</option>
                    <option value="ESCALATED_LEVEL_1">Escalated: Level 1 (Plant GM)</option>
                    <option value="ESCALATED_LEVEL_2">Escalated: Level 2 (Head SCM)</option>
                    <option value="ESCALATED_LEVEL_3">Escalated: Level 3 (Operations VP)</option>
                    <option value="RESOLVED">Resolved / Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Escalated To (Optional)</label>
                  <input
                    type="text"
                    value={actionFormData.escalatedTo}
                    onChange={(e) => setActionFormData({ ...actionFormData, escalatedTo: e.target.value })}
                    placeholder="e.g. SCM VP / Plant GM"
                    className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsActionModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-slate-900 text-white rounded font-medium hover:bg-slate-800 transition-colors"
                >
                  Save Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Plan Freeze Confirmation & Common Parts Allocation */}
      {isFreezeModalOpen && freezeTargetFG && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                {freezeTargetFG.currentStatus === 'FROZEN' ? (
                  <Unlock className="w-4 h-4 text-amber-600" />
                ) : (
                  <Lock className="w-4 h-4 text-emerald-600" />
                )}
                <h3 className="font-semibold text-slate-900 text-sm">
                  {freezeTargetFG.currentStatus === 'FROZEN'
                    ? `Unfreeze Plan: ${freezeTargetFG.fgCode}`
                    : `Freeze Plan: ${freezeTargetFG.fgCode}`}
                </h3>
              </div>
              <button
                onClick={() => setIsFreezeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="font-semibold text-slate-900">{freezeTargetFG.fgDescription}</div>
                <div className="text-slate-600 mt-1">
                  Weekly Gross Target:{' '}
                  <span className="font-mono font-bold text-slate-900">
                    {freezeTargetFG.grossTarget.toLocaleString()} units
                  </span>
                </div>
                {freezeTargetFG.currentStatus !== 'FROZEN' && (
                  <p className="text-xs text-slate-500 mt-2">
                    Freezing this plan will reserve all required BOM components and shared common parts in the MB52 unrestricted pool for this FG line.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Supply Planner</label>
                <input
                  type="text"
                  value={freezePlannerName}
                  onChange={(e) => setFreezePlannerName(e.target.value)}
                  className="w-full border border-slate-200 rounded px-2.5 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Freeze / Release Notes</label>
                <textarea
                  rows={2}
                  value={freezeNotes}
                  onChange={(e) => setFreezeNotes(e.target.value)}
                  className="w-full border border-slate-200 rounded p-2 text-slate-800 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFreezeModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:text-slate-800 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFreeze}
                  className={`px-4 py-1.5 rounded font-medium text-white transition-colors ${
                    freezeTargetFG.currentStatus === 'FROZEN'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {freezeTargetFG.currentStatus === 'FROZEN' ? 'Confirm Unfreeze' : 'Confirm Freeze Plan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
