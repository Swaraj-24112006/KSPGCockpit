import React from 'react';
import { PpsrReport } from '../../../../types';
import { Check, Compass, Edit3, Plus, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Field, Input, Select, Tabs, Textarea } from '../../../../ui';

export const PPSR_PRESENTATION_STEPS = [
  { id: 1, title: '1. Problem definition and facts', subtitle: '5W2H problem statement and initial evidence' },
  { id: 2, title: '2. Emergency containment', subtitle: 'Immediate actions and non-conformity controls' },
  { id: 3, title: '3. Cause localization and root cause', subtitle: 'Ishikawa 6M fishbone / PSQ elimination tree and 5-Why' },
  { id: 4, title: '4. Corrective actions (PCA)', subtitle: 'Permanent solution and countermeasure roadmap' },
  { id: 5, title: '5. Effectiveness and financials', subtitle: 'Rejection trend and cost savings validation' },
  { id: 6, title: '6. Standardization and MF', subtitle: 'SOP/WI updates and minifactory deployment' },
  { id: 7, title: '7. Yokoten / read-across', subtitle: 'Horizontal deployment to sister lines' },
  { id: 8, title: '8. Committee sign-off', subtitle: 'Steering review, decision and approval' }
];

interface PpsrPresentationSidebarProps {
  report: PpsrReport;
  canReview?: boolean;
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
  canReview = true,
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
  const decisionTone = decision === 'Approved' ? 'ok' : decision === 'Re-work Needed' ? 'danger' : 'warn';

  return (
    <div className="w-full md:w-80 lg:w-96 bg-surface border-r border-line flex flex-col shrink-0 z-20 overflow-hidden">
      <div className="p-4 bg-sunken border-b border-line shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-brand-tint text-brand-ink rounded-md">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-brand-ink block">
                PPSR steering presentation
              </span>
              <span className="text-xs font-code font-medium text-ink-muted">{report.ppsrNo}</span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={X}
            onClick={onClose}
            title="Close presentation mode (Esc)"
            aria-label="Close presentation mode"
          />
        </div>

        <h2 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
          {report.title}
        </h2>

        <div className="mt-3 pt-3 border-t border-line grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-ink-muted block text-xs">Leader / Owner</span>
            <span className="font-semibold text-ink truncate block">{report.projectLeader || report.leadOwner || 'Unassigned'}</span>
          </div>
          <div>
            <span className="text-ink-muted block text-xs">Plant / Line</span>
            <span className="font-semibold text-ink truncate block">{report.plant || 'Main Line'}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between bg-surface p-2 rounded-md border border-line text-xs">
          <span className="text-xs font-medium text-ink-muted">Committee decision:</span>
          <Badge tone={decisionTone} dot>{decision}</Badge>
        </div>
      </div>

      <div className="px-3 bg-surface shrink-0">
        <Tabs
          value={activeLeftTab}
          onChange={(id) => setActiveLeftTab(id as 'steps' | 'feedback')}
          tabs={[
            { id: 'steps', label: '8 steps menu' },
            {
              id: 'feedback',
              label: 'Feedback',
              count: unresolvedFeedbackCount > 0 ? unresolvedFeedbackCount : totalFeedbackCount || undefined,
            },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {activeLeftTab === 'steps' && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-ink-muted block px-2 pt-1">
              Select slide step to present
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
                  className={`w-full text-left p-2.5 rounded-lg transition border cursor-pointer flex items-center justify-between ${
                    isCurrent
                      ? 'bg-brand text-white border-brand font-semibold'
                      : 'bg-surface text-ink border-line hover:bg-sunken'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0 pr-2">
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 ${
                        isCurrent ? 'bg-surface text-brand-ink' : 'bg-sunken text-ink-muted'
                      }`}
                    >
                      {step.id}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate leading-snug">
                        {step.title.split('. ')[1]}
                      </div>
                      <div className={`text-xs truncate ${isCurrent ? 'text-white/80 font-normal' : 'text-ink-muted'}`}>
                        {step.subtitle}
                      </div>
                    </div>
                  </div>

                  {hasPendingFix && (
                    <span className="w-2.5 h-2.5 rounded-full bg-warn border border-surface shrink-0" title="Feedback pending on this step" />
                  )}
                </button>
              );
            })}

            {canReview && (
              <div className="mt-4 pt-4 border-t border-line space-y-2 px-1">
                <span className="text-xs font-medium text-ink-muted block">
                  Quick committee decision
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={decision === 'Approved' ? 'primary' : 'secondary'}
                    onClick={() => handleSaveDecision('Approved')}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={decision === 'Re-work Needed' ? 'danger' : 'secondary'}
                    onClick={() => handleSaveDecision('Re-work Needed')}
                  >
                    Re-work
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={decision === 'In Review' ? 'primary' : 'secondary'}
                    onClick={() => handleSaveDecision('In Review')}
                  >
                    Hold
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeLeftTab === 'feedback' && (
          <div className="space-y-4">
            {canReview && (
              <Card padding="md" className="bg-sunken">
                <form onSubmit={handleAddFeedback} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">
                      Log feedback for step 0{currentStep}
                    </span>
                    <Badge tone="info" className="tabular-nums">
                      Slide {currentStep}
                    </Badge>
                  </div>

                  <Field label="Reviewer name / role">
                    <Input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="e.g. Quality Manager"
                    />
                  </Field>

                  <Field label="Feedback classification">
                    <Select
                      value={feedbackType}
                      onChange={(e) => setFeedbackType(e.target.value as any)}
                    >
                      <option value="revision_needed">Revision needed / Correction</option>
                      <option value="clarification">Clarification / Question</option>
                      <option value="approved">Step approved / Good</option>
                      <option value="general">General suggestion</option>
                    </Select>
                  </Field>

                  <Field label="Correction / Comment">
                    <Textarea
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Enter specific feedback or required changes..."
                    />
                  </Field>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={Plus}
                    disabled={!commentText.trim()}
                    className="w-full justify-center"
                  >
                    Save committee note
                  </Button>

                  {feedbackSuccessMsg && (
                    <p className="text-xs text-ok-ink font-medium text-center">
                      {feedbackSuccessMsg}
                    </p>
                  )}
                </form>
              </Card>
            )}

            <div className="space-y-2">
              <span className="text-xs font-medium text-ink-muted block px-1 tabular-nums">
                All committee feedback ({totalFeedbackCount})
              </span>

              {totalFeedbackCount === 0 ? (
                <EmptyState title="No committee notes logged yet" />
              ) : (
                (report.presentationFeedback || []).map((fb) => (
                  <Card
                    key={fb.id}
                    padding="md"
                    stripe={fb.resolved ? 'ok' : fb.feedbackType === 'revision_needed' ? 'danger' : 'brand'}
                    className="space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="neutral">Step {fb.stepNumber}</Badge>
                      <span className="text-xs text-ink-muted">{fb.reviewerName}</span>
                    </div>
                    <p className="text-xs text-ink leading-snug">{fb.comment}</p>

                    <Button
                      type="button"
                      size="sm"
                      variant={fb.resolved ? 'secondary' : 'ghost'}
                      icon={Check}
                      onClick={() => handleToggleResolveFeedback(fb.id)}
                    >
                      {fb.resolved ? 'Resolved by initiator' : 'Mark fixed'}
                    </Button>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {canReview && onOpenEditMode && (
        <div className="p-3 bg-sunken border-t border-line shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={Edit3}
            onClick={() => {
              onClose();
              onOpenEditMode(report);
            }}
            className="w-full justify-center"
          >
            Make direct edits in PPSR
          </Button>
        </div>
      )}
    </div>
  );
}
