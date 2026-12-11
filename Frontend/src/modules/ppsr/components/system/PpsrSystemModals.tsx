import React from 'react';
import { PpsrReport } from '../../../../types';
import { X } from 'lucide-react';

interface PpsrSystemModalsProps {
  reports: PpsrReport[];
  showAddMeeting: boolean;
  setShowAddMeeting: (v: boolean) => void;
  mtgDate: string;
  setMtgDate: (v: string) => void;
  mtgNextReviewDate: string;
  setMtgNextReviewDate: (v: string) => void;
  mtgChairperson: string;
  setMtgChairperson: (v: string) => void;
  mtgAttendees: string;
  setMtgAttendees: (v: string) => void;
  mtgSelectedPpsrIds: string[];
  setMtgSelectedPpsrIds: (v: string[]) => void;
  mtgKeyDiscussionPoints: string;
  setMtgKeyDiscussionPoints: (v: string) => void;
  handleSaveMeetingMinutes: (e: React.FormEvent) => void;
  editingReport: PpsrReport | null;
  setEditingReport: (v: PpsrReport | null) => void;
  editJiraNumber: string;
  setEditJiraNumber: (v: string) => void;
  editWeek: string;
  setEditWeek: (v: string) => void;
  editCoach: string;
  setEditCoach: (v: string) => void;
  editCft: string;
  setEditCft: (v: string) => void;
  editStdStatusMF: 'Pending' | 'Completed' | 'N/A';
  setEditStdStatusMF: (v: 'Pending' | 'Completed' | 'N/A') => void;
  editStdDate: string;
  setEditStdDate: (v: string) => void;
  editResponsibility: string;
  setEditResponsibility: (v: string) => void;
  editPpsrEndDate: string;
  setEditPpsrEndDate: (v: string) => void;
  editProdQtyBefore: number;
  setEditProdQtyBefore: (v: number) => void;
  editRejectedQtyBefore: number;
  setEditRejectedQtyBefore: (v: number) => void;
  editProdQtyAfter: number;
  setEditProdQtyAfter: (v: number) => void;
  editRejectedQtyAfter: number;
  setEditRejectedQtyAfter: (v: number) => void;
  editCustDemandQtyMonth: number;
  setEditCustDemandQtyMonth: (v: number) => void;
  editPerSetRejectionCost: number;
  setEditPerSetRejectionCost: (v: number) => void;
  editEffectivityText: string;
  setEditEffectivityText: (v: string) => void;
  editRemarks: string;
  setEditRemarks: (v: string) => void;
  handleSaveSpreadsheetMetrics: (e: React.FormEvent) => void;
}

export function PpsrSystemModals(props: PpsrSystemModalsProps) {
  return (
    <>
      {props.showAddMeeting && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-mono text-xs font-bold text-slate-300">LOG MINUTES OF REVIEW MEETING</span>
              <button onClick={() => props.setShowAddMeeting(false)} className="text-slate-400 hover:text-white transition p-1 bg-slate-800 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={props.handleSaveMeetingMinutes} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Meeting Date *</label>
                  <input
                    type="date"
                    required
                    value={props.mtgDate}
                    onChange={(e) => props.setMtgDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Next Review Date</label>
                  <input
                    type="date"
                    value={props.mtgNextReviewDate}
                    onChange={(e) => props.setMtgNextReviewDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Meeting Chairperson / Lead *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amit Mehta (Plant Quality Head)"
                  value={props.mtgChairperson}
                  onChange={(e) => props.setMtgChairperson(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Attendees (Comma separated) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sunita Rao, Arjun Mehra, Rajesh Patil"
                  value={props.mtgAttendees}
                  onChange={(e) => props.setMtgAttendees(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Associate Reviewed PPSRs</label>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-2 gap-2 max-h-[110px] overflow-y-auto">
                  {props.reports.map(r => (
                    <label key={r.id} className="flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={props.mtgSelectedPpsrIds.includes(r.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            props.setMtgSelectedPpsrIds([...props.mtgSelectedPpsrIds, r.id]);
                          } else {
                            props.setMtgSelectedPpsrIds(props.mtgSelectedPpsrIds.filter(id => id !== r.id));
                          }
                        }}
                        className="rounded-sm border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <span>{r.ppsrNo}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Key Decisions &amp; Action Plan *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Review findings, status updates, roadblocks, and next actions to drive to completion ASAP..."
                  value={props.mtgKeyDiscussionPoints}
                  onChange={(e) => props.setMtgKeyDiscussionPoints(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-slate-900 resize-none"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => props.setShowAddMeeting(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider font-mono px-5 py-2 rounded-xl transition animate-pulse-subtle"
                >
                  Save Minutes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {props.editingReport && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-end z-50">
          <div className="bg-white h-full w-full max-w-xl shadow-2xl border-l border-slate-200 flex flex-col animate-slideIn">
            <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
              <div>
                <span className="bg-yellow-400 text-yellow-950 px-2.5 py-0.5 rounded-md text-xs font-mono font-black uppercase tracking-widest">
                  SPREADSHEET METRICS LOG
                </span>
                <h3 className="text-sm font-black font-mono tracking-tight text-white mt-1">
                  UPDATE REVIEW â€¢ {props.editingReport.ppsrNo}
                </h3>
              </div>
              <button onClick={() => props.setEditingReport(null)} className="text-slate-400 hover:text-white transition p-1.5 bg-slate-800 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={props.handleSaveSpreadsheetMetrics} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                <h4 className="text-xs font-black uppercase font-mono tracking-wide text-slate-800 mb-2">
                  BE Problem Context Info
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-xs font-mono text-slate-400 uppercase block font-bold">Standard No:</span>
                    <span className="font-bold text-slate-700">{props.editingReport.ppsrNo}</span>
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-400 uppercase block font-bold">Project Title:</span>
                    <span className="font-bold text-slate-700 truncate block" title={props.editingReport.title}>{props.editingReport.title}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">JIRA Reference No</label>
                  <input
                    type="text"
                    placeholder="e.g. JIRA-QA-1082"
                    value={props.editJiraNumber}
                    onChange={(e) => props.setEditJiraNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">PPSR Review Week</label>
                  <input
                    type="text"
                    placeholder="e.g. WK-28"
                    value={props.editWeek}
                    onChange={(e) => props.setEditWeek(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Team Coach / Sponsor</label>
                  <input
                    type="text"
                    placeholder="e.g. Amit Mehta"
                    value={props.editCoach}
                    onChange={(e) => props.setEditCoach(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Cross Functional Team (CFT)</label>
                  <input
                    type="text"
                    placeholder="e.g. Assembly CFT"
                    value={props.editCft}
                    onChange={(e) => props.setEditCft(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Standard (MF) Status</label>
                  <select
                    value={props.editStdStatusMF}
                    onChange={(e: any) => props.setEditStdStatusMF(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="N/A">N/A</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Standard (MF) Date</label>
                  <input
                    type="date"
                    value={props.editStdDate}
                    onChange={(e) => props.setEditStdDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Lead Responsibility</label>
                  <input
                    type="text"
                    required
                    value={props.editResponsibility}
                    onChange={(e) => props.setEditResponsibility(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-600 uppercase font-mono mb-1">PPSR End Date (Yellow Column)</label>
                  <input
                    type="date"
                    value={props.editPpsrEndDate}
                    onChange={(e) => props.setEditPpsrEndDate(e.target.value)}
                    className="w-full bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2 text-xs font-bold text-amber-900 focus:outline-hidden focus:border-yellow-500"
                  />
                </div>
              </div>

              <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-200 space-y-4">
                <h4 className="text-xs font-black uppercase font-mono tracking-wide text-slate-800 border-b pb-2">
                  Production vs Rejection Sizing
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Prod Qty (Before)</label>
                    <input
                      type="number"
                      value={props.editProdQtyBefore}
                      onChange={(e) => props.setEditProdQtyBefore(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Rejected Qty (Before)</label>
                    <input
                      type="number"
                      value={props.editRejectedQtyBefore}
                      onChange={(e) => props.setEditRejectedQtyBefore(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Prod Qty (After)</label>
                    <input
                      type="number"
                      value={props.editProdQtyAfter}
                      onChange={(e) => props.setEditProdQtyAfter(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Rejected Qty (After)</label>
                    <input
                      type="number"
                      value={props.editRejectedQtyAfter}
                      onChange={(e) => props.setEditRejectedQtyAfter(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200/60">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Monthly Cust Demand</label>
                    <input
                      type="number"
                      value={props.editCustDemandQtyMonth}
                      onChange={(e) => props.setEditCustDemandQtyMonth(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Per Set Rejection Cost (â‚¹)</label>
                    <input
                      type="number"
                      value={props.editPerSetRejectionCost}
                      onChange={(e) => props.setEditPerSetRejectionCost(Math.max(0, Number(e.target.value)))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                    />
                  </div>
                </div>

                <div className="bg-slate-900 text-slate-300 p-4 rounded-xl space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <span>% Rej (Before):</span>
                    <span className="text-red-400 font-bold">
                      {(props.editProdQtyBefore > 0 ? (props.editRejectedQtyBefore / props.editProdQtyBefore * 100) : 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>% Rej (After):</span>
                    <span className="text-emerald-400 font-bold">
                      {(props.editProdQtyAfter > 0 ? (props.editRejectedQtyAfter / props.editProdQtyAfter * 100) : 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-1.5 mt-1.5 font-bold">
                    <span className="text-white">PROJECTED SAVINGS / MONTH:</span>
                    <span className="text-emerald-400">
                      â‚¹{Math.round(
                        Math.max(0,
                          (props.editProdQtyBefore > 0 ? (props.editRejectedQtyBefore / props.editProdQtyBefore) : 0) -
                          (props.editProdQtyAfter > 0 ? (props.editRejectedQtyAfter / props.editProdQtyAfter) : 0)
                        ) * props.editCustDemandQtyMonth * props.editPerSetRejectionCost
                      ).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Effectivity Results Summary</label>
                <input
                  type="text"
                  placeholder="e.g. Zero defects achieved after implementation."
                  value={props.editEffectivityText}
                  onChange={(e) => props.setEditEffectivityText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Any additional feedback or validation results..."
                  value={props.editRemarks}
                  onChange={(e) => props.setEditRemarks(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex space-x-3 shrink-0 pt-4 border-t border-slate-100 justify-end">
                <button
                  type="button"
                  onClick={() => props.setEditingReport(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-5 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-7 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider transition"
                >
                  Save Metrics
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
