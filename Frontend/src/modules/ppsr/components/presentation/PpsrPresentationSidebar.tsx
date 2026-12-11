import React from 'react';
import { PpsrReport } from '../../../../types';
import { Check, Compass, Edit3, MessageSquare, Plus, X } from 'lucide-react';

export const PPSR_PRESENTATION_STEPS = [
  { id: 1, title: '1. Problem Definition & Facts', subtitle: '5W2H Problem Statement & Initial Evidence' },
  { id: 2, title: '2. Emergency Containment', subtitle: 'Immediate Actions & Non-Conformity Controls' },
  { id: 3, title: '3. Cause Localization & Root Cause', subtitle: 'Ishikawa 6M Fishbone / PSQ Elimination Tree & 5-Why' },
  { id: 4, title: '4. Corrective Actions (PCA)', subtitle: 'Permanent Solution & Countermeasure Roadmap' },
  { id: 5, title: '5. Effectiveness & Financials', subtitle: 'Rejection Trend & Cost Savings Validation' },
  { id: 6, title: '6. Standardization & MF', subtitle: 'SOP/WI Updates & Minifactory Deployment' },
  { id: 7, title: '7. Yokoten / Read-Across', subtitle: 'Horizontal Deployment to Sister Lines' },
  { id: 8, title: '8. Committee Sign-off', subtitle: 'Steering Review, Decision & Approval' }
];

interface PpsrPresentationSidebarProps {
  report: PpsrReport;
  currentStep: number;
  setCurrentStep: (s: number) => void;
  activeLeftTab: 'steps' | 'feedback';
  setActiveLeftTab: (t: 'steps' | 'feedback') => void;
  decision: 'Approved' | 'Re-work Needed' | 'In Review';
  handleSaveDecision: (d: 'Approved' | 'Re-work Needed' | 'In Review') => void;
  totalFeedbackCount: number;
  unresolvedFeedbackCount: number;
  reviewerName: string;
  setReviewerName: (v: string) => void;
  feedbackType: 'revision_needed' | 'clarification' | 'approved' | 'general';
  setFeedbackType: (v: 'revision_needed' | 'clarification' | 'approved' | 'general') => void;
  commentText: string;
  setCommentText: (v: string) => void;
  feedbackSuccessMsg: string;
  handleAddFeedback: (e: React.FormEvent) => void;
  handleToggleResolveFeedback: (id: string) => void;
  onClose: () => void;
  onOpenEditMode?: (report: PpsrReport) => void;
}

export function PpsrPresentationSidebar({
  report,
  currentStep,
  setCurrentStep,
  activeLeftTab,
  setActiveLeftTab,
  decision,
  handleSaveDecision,
  totalFeedbackCount,
  unresolvedFeedbackCount,
  reviewerName,
  setReviewerName,
  feedbackType,
  setFeedbackType,
  commentText,
  setCommentText,
  feedbackSuccessMsg,
  handleAddFeedback,
  handleToggleResolveFeedback,
  onClose,
  onOpenEditMode,
}: PpsrPresentationSidebarProps) {
  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-300 flex flex-col shrink-0 shadow-xl z-20 overflow-hidden">
      <div className="p-4 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white shrink-0 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-indigo-600 rounded-xl shadow-xs">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-indigo-300 font-mono block">
                PPSR STEERING PRESENTATION
              </span>
              <span className="text-xs font-mono font-bold text-slate-300">[{report.ppsrNo}]</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white rounded-xl transition cursor-pointer"
            title="Close Presentation Mode (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="text-sm font-bold text-white line-clamp-2 leading-snug">
          {report.title}
        </h2>

        <div className="mt-3 pt-3 border-t border-indigo-800/60 grid grid-cols-2 gap-2 text-xs font-mono">
          <div>
            <span className="text-indigo-300 block text-xs uppercase">Leader / Owner</span>
            <span className="font-bold text-white truncate block">{report.projectLeader || report.leadOwner || 'Unassigned'}</span>
          </div>
          <div>
            <span className="text-indigo-300 block text-xs uppercase">Plant / Line</span>
            <span className="font-bold text-white truncate block">{report.plant || 'Main Line'}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between bg-black/30 p-2 rounded-xl border border-white/10 text-xs">
          <span className="text-xs uppercase font-mono font-bold text-slate-300">Committee Decision:</span>
          <span className={`px-2.5 py-0.5 rounded-full font-bold font-mono text-xs uppercase ${decision === 'Approved'
              ? 'bg-emerald-500 text-white shadow-xs'
              : decision === 'Re-work Needed'
                ? 'bg-red-500 text-white shadow-xs animate-pulse'
                : 'bg-amber-500 text-slate-950 font-black'
            }`}>
            {decision}
          </span>
        </div>
      </div>

      <div className="flex border-b border-slate-200 bg-slate-50 p-1 shrink-0 font-mono text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveLeftTab('steps')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${activeLeftTab === 'steps'
              ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
            }`}
        >
          <span>ðŸ“œ 8 Steps Menu</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveLeftTab('feedback')}
          className={`flex-1 py-2 rounded-lg text-center transition cursor-pointer flex items-center justify-center space-x-1.5 ${activeLeftTab === 'feedback'
              ? 'bg-white text-indigo-700 shadow-xs border border-slate-200 font-black'
              : 'text-slate-600 hover:text-slate-900'
            }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Feedback</span>
          {totalFeedbackCount > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-xs font-black ${unresolvedFeedbackCount > 0 ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
              {unresolvedFeedbackCount > 0 ? `${unresolvedFeedbackCount}` : totalFeedbackCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'steps' && (
          <div className="space-y-1.5 animate-fade-in">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono block px-2 pt-1">
              Select Slide Step to Present
            </span>

            {PPSR_PRESENTATION_STEPS.map((step) => {
              const isCurrent = step.id === currentStep;
              const stepFeedbackList = (report.presentationFeedback || []).filter(f => f.stepNumber === step.id);
              const hasPendingFix = stepFeedbackList.some(f => !f.resolved);

              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`w-full text-left p-3 rounded-xl transition border cursor-pointer flex items-center justify-between ${isCurrent
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md font-bold'
                      : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-start space-x-2.5 min-w-0 pr-2">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black font-mono shrink-0 ${isCurrent ? 'bg-white text-indigo-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-snug">
                        {step.title.split('. ')[1]}
                      </div>
                      <div className={`text-xs truncate ${isCurrent ? 'text-indigo-100 font-normal' : 'text-slate-500'}`}>
                        {step.subtitle}
                      </div>
                    </div>
                  </div>

                  {hasPendingFix && (
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-white animate-pulse shrink-0" title="Feedback pending on this step" />
                  )}
                </button>
              );
            })}

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2 px-1">
              <span className="text-xs font-bold uppercase font-mono text-slate-500 block">
                Quick Committee Decision
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSaveDecision('Approved')}
                  className={`py-2 px-1 rounded-lg font-mono font-bold text-xs uppercase text-center transition border cursor-pointer ${decision === 'Approved'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-emerald-800 border-slate-200 hover:bg-emerald-50'
                    }`}
                >
                  âœ“ Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDecision('Re-work Needed')}
                  className={`py-2 px-1 rounded-lg font-mono font-bold text-xs uppercase text-center transition border cursor-pointer ${decision === 'Re-work Needed'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-slate-50 text-red-800 border-slate-200 hover:bg-red-50'
                    }`}
                >
                  âš ï¸ Re-work
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDecision('In Review')}
                  className={`py-2 px-1 rounded-lg font-mono font-bold text-xs uppercase text-center transition border cursor-pointer ${decision === 'In Review'
                      ? 'bg-amber-500 text-slate-950 border-amber-500 font-black shadow-xs'
                      : 'bg-slate-50 text-amber-900 border-slate-200 hover:bg-amber-50'
                    }`}
                >
                  â³ Hold
                </button>
              </div>
            </div>
          </div>
        )}

        {activeLeftTab === 'feedback' && (
          <div className="space-y-4 animate-fade-in">
            <form onSubmit={handleAddFeedback} className="bg-indigo-50/60 p-3.5 rounded-2xl border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider font-mono text-indigo-900">
                  Log Feedback for Step 0{currentStep}
                </span>
                <span className="text-xs font-mono text-indigo-700 font-bold bg-indigo-100 px-2 py-0.5 rounded-md">
                  Slide {currentStep}
                </span>
              </div>

              <div>
                <label className="text-xs text-slate-600 uppercase font-mono font-bold block mb-1">Reviewer Name / Role</label>
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Quality Manager"
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none font-sans"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 uppercase font-mono font-bold block mb-1">Feedback Classification</label>
                <select
                  value={feedbackType}
                  onChange={(e) => setFeedbackType(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none font-mono"
                >
                  <option value="revision_needed">ðŸ”´ Revision Needed / Correction</option>
                  <option value="clarification">â“ Clarification / Question</option>
                  <option value="approved">âœ… Step Approved / Good</option>
                  <option value="general">ðŸ’¬ General Suggestion</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-600 uppercase font-mono font-bold block mb-1">Correction / Comment</label>
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Enter specific feedback or required changes..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none font-sans"
                />
              </div>

              <button
                type="submit"
                disabled={!commentText.trim()}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl font-mono uppercase tracking-wider transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Save Committee Note</span>
              </button>

              {feedbackSuccessMsg && (
                <p className="text-xs font-mono text-emerald-700 font-bold text-center animate-fade-in">
                  {feedbackSuccessMsg}
                </p>
              )}
            </form>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono block px-1">
                All Committee Feedback ({totalFeedbackCount})
              </span>

              {totalFeedbackCount === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-medium bg-slate-50 rounded-xl border border-slate-200 border-dashed">
                  No committee notes logged yet.
                </div>
              ) : (
                (report.presentationFeedback || []).map((fb) => (
                  <div
                    key={fb.id}
                    className={`p-3 rounded-xl border transition text-xs space-y-1.5 ${fb.resolved
                        ? 'bg-slate-50 border-slate-200 text-slate-600'
                        : fb.feedbackType === 'revision_needed'
                          ? 'bg-red-50/80 border-red-200 text-red-950'
                          : 'bg-indigo-50/80 border-indigo-200 text-indigo-950'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold font-mono text-xs bg-white px-2 py-0.5 rounded border border-slate-200">
                        Step {fb.stepNumber}
                      </span>
                      <span className="text-xs font-mono text-slate-500">{fb.reviewerName}</span>
                    </div>
                    <p className="font-medium text-slate-800 leading-snug">{fb.comment}</p>

                    <button
                      type="button"
                      onClick={() => handleToggleResolveFeedback(fb.id)}
                      className={`text-xs font-bold font-mono uppercase px-2 py-1 rounded transition cursor-pointer flex items-center space-x-1 ${fb.resolved
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{fb.resolved ? 'Resolved by Initiator' : 'Mark Fixed'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {onOpenEditMode && (
        <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEditMode(report);
            }}
            className="w-full py-2 px-3 bg-white hover:bg-slate-100 text-indigo-700 rounded-xl text-xs font-bold border border-indigo-200 shadow-xs transition cursor-pointer flex items-center justify-center space-x-2"
          >
            <Edit3 className="w-4 h-4 text-indigo-600" />
            <span>Make Direct Edits in PPSR</span>
          </button>
        </div>
      )}
    </div>
  );
}
