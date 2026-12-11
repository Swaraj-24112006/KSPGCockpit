import React from 'react';
import { PpsrReport } from '../../../../types';
import { Check, X } from 'lucide-react';

interface PpsrReviewAuditModalProps {
  reviewModalReport: PpsrReport;
  onClose: () => void;
  committeeDecision: 'Approved' | 'In-Progress' | 'Re-work Needed' | 'Closed';
  setCommitteeDecision: (v: 'Approved' | 'In-Progress' | 'Re-work Needed' | 'Closed') => void;
  stdStatusMF: 'Pending' | 'Completed' | 'N/A';
  setStdStatusMF: (v: 'Pending' | 'Completed' | 'N/A') => void;
  ppsrEndDate: string;
  setPpsrEndDate: (v: string) => void;
  stdDate: string;
  setStdDate: (v: string) => void;
  jiraNumber: string;
  setJiraNumber: (v: string) => void;
  week: string;
  setWeek: (v: string) => void;
  coach: string;
  setCoach: (v: string) => void;
  cft: string;
  setCft: (v: string) => void;
  prodQtyBefore: number;
  setProdQtyBefore: (v: number) => void;
  rejectedQtyBefore: number;
  setRejectedQtyBefore: (v: number) => void;
  prodQtyAfter: number;
  setProdQtyAfter: (v: number) => void;
  rejectedQtyAfter: number;
  setRejectedQtyAfter: (v: number) => void;
  custDemandQtyMonth: number;
  setCustDemandQtyMonth: (v: number) => void;
  perSetRejectionCost: number;
  setPerSetRejectionCost: (v: number) => void;
  calcCostSaveMonth: number;
  steeringCommitteeSign: string;
  setSteeringCommitteeSign: (v: string) => void;
  remarks: string;
  setRemarks: (v: string) => void;
  successMessage: string | null;
  handleSaveReviewModal: () => void;
}

export function PpsrReviewAuditModal({
  reviewModalReport,
  onClose,
  committeeDecision,
  setCommitteeDecision,
  stdStatusMF,
  setStdStatusMF,
  ppsrEndDate,
  setPpsrEndDate,
  stdDate,
  setStdDate,
  jiraNumber,
  setJiraNumber,
  week,
  setWeek,
  coach,
  setCoach,
  cft,
  setCft,
  prodQtyBefore,
  setProdQtyBefore,
  rejectedQtyBefore,
  setRejectedQtyBefore,
  prodQtyAfter,
  setProdQtyAfter,
  rejectedQtyAfter,
  setRejectedQtyAfter,
  custDemandQtyMonth,
  setCustDemandQtyMonth,
  perSetRejectionCost,
  setPerSetRejectionCost,
  calcCostSaveMonth,
  steeringCommitteeSign,
  setSteeringCommitteeSign,
  remarks,
  setRemarks,
  successMessage,
  handleSaveReviewModal,
}: PpsrReviewAuditModalProps) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-fade-in">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center space-x-2">
            <span className="bg-violet-500/20 text-violet-300 border border-violet-500/30 px-2 py-0.5 rounded text-xs font-mono font-black uppercase">
              AUDIT DECISION
            </span>
            <span className="text-xs font-mono font-bold text-slate-200">
              {reviewModalReport.ppsrNo} â€¢ {reviewModalReport.title}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition p-1 bg-slate-800 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">
                Committee Decision *
              </label>
              <select
                value={committeeDecision}
                onChange={(e: any) => setCommitteeDecision(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-800 focus:outline-none"
              >
                <option value="Approved">ðŸ† Approved</option>
                <option value="In-Progress">âš™ï¸ In-Progress</option>
                <option value="Re-work Needed">âš ï¸ Re-work Needed</option>
                <option value="Closed">âœ… Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1">
                Standard (MF) Status *
              </label>
              <select
                value={stdStatusMF}
                onChange={(e: any) => setStdStatusMF(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-800 focus:outline-none"
              >
                <option value="Pending">â³ Pending</option>
                <option value="Completed">âœ… Completed</option>
                <option value="N/A">N/A</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-yellow-50/70 p-4 rounded-2xl border border-yellow-200">
            <div>
              <label className="block text-xs font-black text-yellow-950 uppercase font-mono mb-1">
                ðŸŸ¡ PPSR End Date (Yellow Column) *
              </label>
              <input
                type="date"
                value={ppsrEndDate}
                onChange={(e) => setPpsrEndDate(e.target.value)}
                className="w-full bg-white border border-yellow-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-yellow-900 uppercase font-mono mb-1">
                Standardization Date (Std Date)
              </label>
              <input
                type="date"
                value={stdDate}
                onChange={(e) => setStdDate(e.target.value)}
                className="w-full bg-white border border-yellow-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">JIRA Ref</label>
              <input
                type="text"
                value={jiraNumber}
                onChange={(e) => setJiraNumber(e.target.value)}
                placeholder="e.g. JIRA-QA-1082"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Review Week</label>
              <input
                type="text"
                value={week}
                onChange={(e) => setWeek(e.target.value)}
                placeholder="WK-28"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">Coach</label>
              <input
                type="text"
                value={coach}
                onChange={(e) => setCoach(e.target.value)}
                placeholder="Amit Mehta"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">CFT</label>
              <input
                type="text"
                value={cft}
                onChange={(e) => setCft(e.target.value)}
                placeholder="Assembly CFT"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800"
              />
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b pb-1.5">
              <span className="text-xs font-black uppercase font-mono text-emerald-700">
                ðŸ“Š Financial Savings &amp; Defect Reduction Audit
              </span>
              <span className="text-xs font-mono text-slate-400">
                Live dynamic calculation
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Prod Qty (Before)</label>
                <input
                  type="number"
                  value={prodQtyBefore}
                  onChange={(e) => setProdQtyBefore(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Rej Qty (Before)</label>
                <input
                  type="number"
                  value={rejectedQtyBefore}
                  onChange={(e) => setRejectedQtyBefore(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-rose-600"
                />
              </div>
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Prod Qty (After)</label>
                <input
                  type="number"
                  value={prodQtyAfter}
                  onChange={(e) => setProdQtyAfter(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Rej Qty (After)</label>
                <input
                  type="number"
                  value={rejectedQtyAfter}
                  onChange={(e) => setRejectedQtyAfter(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Cust Demand / Mo</label>
                <input
                  type="number"
                  value={custDemandQtyMonth}
                  onChange={(e) => setCustDemandQtyMonth(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[8px] font-bold uppercase text-slate-400 font-mono mb-1">Per Set Rej Cost (â‚¹)</label>
                <input
                  type="number"
                  value={perSetRejectionCost}
                  onChange={(e) => setPerSetRejectionCost(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-xl flex flex-col justify-center text-center">
                <span className="text-[8px] font-bold uppercase text-emerald-700 font-mono">Calculated Monthly Save</span>
                <span className="text-xs font-black text-emerald-800 font-mono">â‚¹{calcCostSaveMonth.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">
              Steering Committee Lead Sign-off
            </label>
            <input
              type="text"
              value={steeringCommitteeSign}
              onChange={(e) => setSteeringCommitteeSign(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase font-mono mb-1">
              Committee Review Remarks &amp; Feedback *
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Record steering review findings, audit notes, or required adjustments..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 resize-none"
            />
          </div>

          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs font-mono font-bold flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="bg-slate-50 px-6 py-4 flex items-center justify-between border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveReviewModal}
            className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black uppercase tracking-wider font-mono px-6 py-2.5 rounded-xl transition shadow-md shadow-violet-200"
          >
            Save Committee Decision
          </button>
        </div>
      </div>
    </div>
  );
}
