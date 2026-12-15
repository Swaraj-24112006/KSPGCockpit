import React, { useState, useEffect } from 'react';
import { PpsrReport, PpsrCommitteeFeedback } from '../../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button } from '../../ui';
import { PpsrPresentationSidebar, PPSR_PRESENTATION_STEPS } from './components/presentation/PpsrPresentationSidebar';
import { PpsrPresentationSlidesEarly } from './components/presentation/PpsrPresentationSlidesEarly';
import { PpsrPresentationSlidesLate } from './components/presentation/PpsrPresentationSlidesLate';

interface PpsrPresentationModeProps {
  report: PpsrReport;
  canReview?: boolean;
  onClose: () => void;
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => void;
  onOpenEditMode?: (report: PpsrReport) => void;
}

export default function PpsrPresentationMode({
  report,
  canReview = true,
  onClose,
  onUpdateReport,
  onOpenEditMode
}: PpsrPresentationModeProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [activeLeftTab, setActiveLeftTab] = useState<'steps' | 'feedback'>('steps');

  const [reviewerName, setReviewerName] = useState('Committee Reviewer');
  const [feedbackType, setFeedbackType] = useState<'revision_needed' | 'clarification' | 'approved' | 'general'>('revision_needed');
  const [commentText, setCommentText] = useState('');
  const [feedbackSuccessMsg, setFeedbackSuccessMsg] = useState('');

  const [decision, setDecision] = useState<'Approved' | 'Re-work Needed' | 'In Review'>(report.committeeDecision || 'In Review');
  const [slide3Approach, setSlide3Approach] = useState<'both' | 'fishbone' | 'psq'>(
    report.causeLocalizationApproach || (report.psqTreeData ? 'both' : 'fishbone')
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && currentStep < 8) {
        setCurrentStep(prev => prev + 1);
      } else if (e.key === 'ArrowLeft' && currentStep > 1) {
        setCurrentStep(prev => prev - 1);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, onClose]);

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const newFeedback: PpsrCommitteeFeedback = {
      id: 'fb-' + Date.now(),
      stepNumber: currentStep,
      stepTitle: PPSR_PRESENTATION_STEPS[currentStep - 1].title,
      reviewerName: reviewerName.trim() || 'Committee Member',
      feedbackType,
      comment: commentText.trim(),
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      resolved: false
    };

    const existingFeedback = report.presentationFeedback || [];
    const updatedList = [newFeedback, ...existingFeedback];

    onUpdateReport(report.id, {
      presentationFeedback: updatedList,
      committeeDecision: decision
    });

    setCommentText('');
    setFeedbackSuccessMsg(`Feedback saved for Step ${currentStep}`);
    setTimeout(() => setFeedbackSuccessMsg(''), 3000);
  };

  const handleToggleResolveFeedback = (feedbackId: string) => {
    const existingFeedback = report.presentationFeedback || [];
    const updatedList = existingFeedback.map(item =>
      item.id === feedbackId ? { ...item, resolved: !item.resolved } : item
    );
    onUpdateReport(report.id, { presentationFeedback: updatedList });
  };

  const handleSaveDecision = (newDecision: 'Approved' | 'Re-work Needed' | 'In Review') => {
    setDecision(newDecision);
    const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const keepAlreadyClosed =
      newDecision === 'Approved' && report.status === 'Closed' && Boolean(report.closingDate);
    onUpdateReport(report.id, {
      committeeDecision: newDecision,
      committeeDecisionDate: localToday,
      status: keepAlreadyClosed ? 'Closed' : 'In-Progress',
      closingDate: keepAlreadyClosed ? report.closingDate : '',
    });
  };

  const facts = report.factsAnalysis || {
    whatIs: '', whatIsNot: '',
    whereIs: '', whereIsNot: '',
    howIs: '', howIsNot: '',
    whenIs: '', whenIsNot: ''
  };

  const containmentList = report.containmentActionsList || (report.containmentAction ? [
    { no: 1, action: report.containmentAction, responsible: report.leadOwner || 'TBD', date: report.targetDate || '', status: 'implemented' as const }
  ] : []);

  const rawIshikawa = report.ishikawa || (report as any).fishbone || {};
  const ishikawa = {
    man: rawIshikawa.man || [],
    machine: rawIshikawa.machine || [],
    material: rawIshikawa.material || [],
    methods: rawIshikawa.methods || rawIshikawa.method || [],
    milieu: rawIshikawa.milieu || rawIshikawa.environment || [],
    measurement: rawIshikawa.measurement || rawIshikawa.measurements || []
  };

  const ishikawaRootCauses = React.useMemo(() => {
    const raw = report.ishikawaRootCauses || (report as any).ishikawa_root_causes || [];
    return Array.isArray(raw)
      ? raw.filter((rc: any) => rc && typeof rc === 'object' && String(rc.text || '').trim())
      : [];
  }, [report.ishikawaRootCauses, (report as any).ishikawa_root_causes]);

  const rawFiveWhys = report.fiveWhysList;
  const fiveWhys: Array<{ heading: string; whys: string[] }> = Array.isArray(rawFiveWhys)
    ? rawFiveWhys
    : rawFiveWhys && typeof rawFiveWhys === 'object' && ('column1' in rawFiveWhys || 'column2' in rawFiveWhys || 'column3' in rawFiveWhys)
      ? [
          ...((rawFiveWhys as any).column1?.length ? [{ heading: 'Root Cause 1', whys: (rawFiveWhys as any).column1 }] : []),
          ...((rawFiveWhys as any).column2?.length ? [{ heading: 'Root Cause 2', whys: (rawFiveWhys as any).column2 }] : []),
          ...((rawFiveWhys as any).column3?.length ? [{ heading: 'Root Cause 3', whys: (rawFiveWhys as any).column3 }] : []),
        ]
      : report.rootCauseAnalysis
        ? [{ heading: 'Root Cause 1', whys: report.rootCauseAnalysis.split('\n') }]
        : [];

  const correctiveList = report.correctiveActionsList || (report.permanentCorrectiveAction ? [
    { no: 1, measure: report.permanentCorrectiveAction, responsible: report.leadOwner || 'TBD', deadline: report.targetDate || '', status: 'completed' as const }
  ] : []);

  const standardizationList = report.standardizationList || [];
  const readAcrossList = report.readAcrossList || [];

  const chartData = report.defectTrendData && report.defectTrendData.length > 0
    ? report.defectTrendData.map(d => ({
        name: d.date || (d as any).name || (d as any).stage || 'Stage',
        value: Number(d.defectsCount ?? (d as any).defects_count ?? (d as any).value ?? 0)
      }))
    : ((report.effectivenessChartData && report.effectivenessChartData.length > 0)
      ? report.effectivenessChartData.map(d => ({
          name: d.name || (d as any).date || 'Stage',
          value: Number(d.value ?? (d as any).defectsCount ?? (d as any).defects_count ?? 0)
        }))
      : [
        { name: 'Day 1 (Initial)', value: report.pctBefore || 6.2 },
        { name: 'Day 2 (Manual)', value: 3.5 },
        { name: 'Day 3 (Fluid Revert)', value: 1.1 },
        { name: 'Day 4 (PLC Cycle)', value: 0.3 },
        { name: 'Day 5 (Current)', value: report.pctAfter || 0.1 }
      ]);

  const totalFeedbackCount = (report.presentationFeedback || []).length;
  const unresolvedFeedbackCount = (report.presentationFeedback || []).filter(f => !f.resolved).length;

  return (
    <div
      data-theme="control-room"
      className="fixed inset-0 bg-canvas text-ink z-50 flex flex-col md:flex-row overflow-hidden"
    >
      <PpsrPresentationSidebar
        report={report}
        canReview={canReview}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        activeLeftTab={activeLeftTab}
        setActiveLeftTab={setActiveLeftTab}
        decision={decision}
        handleSaveDecision={handleSaveDecision}
        totalFeedbackCount={totalFeedbackCount}
        unresolvedFeedbackCount={unresolvedFeedbackCount}
        reviewerName={reviewerName}
        setReviewerName={setReviewerName}
        feedbackType={feedbackType}
        setFeedbackType={setFeedbackType}
        commentText={commentText}
        setCommentText={setCommentText}
        feedbackSuccessMsg={feedbackSuccessMsg}
        handleAddFeedback={handleAddFeedback}
        handleToggleResolveFeedback={handleToggleResolveFeedback}
        onClose={onClose}
        onOpenEditMode={onOpenEditMode}
      />

      <div className="flex-1 flex flex-col overflow-hidden bg-canvas">
        <div className="bg-surface border-b border-line px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="info" className="tabular-nums">
                Step 0{currentStep} of 8
              </Badge>
              <span className="text-xs font-medium text-ink-muted">
                PPSR methodology presentation
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-ink mt-1">
              {PPSR_PRESENTATION_STEPS[currentStep - 1].title}
            </h1>
            <p className="text-sm text-ink-muted mt-0.5">
              {PPSR_PRESENTATION_STEPS[currentStep - 1].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              disabled={currentStep === 1}
              icon={ChevronLeft}
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
            >
              Previous step
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={currentStep === 8}
              onClick={() => setCurrentStep(prev => Math.min(8, prev + 1))}
            >
              <span>Next step</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          <PpsrPresentationSlidesEarly
            currentStep={currentStep}
            report={report}
            facts={facts}
            containmentList={containmentList}
            ishikawa={ishikawa}
            ishikawaRootCauses={ishikawaRootCauses}
            fiveWhys={fiveWhys}
            correctiveList={correctiveList}
            slide3Approach={slide3Approach}
            setSlide3Approach={setSlide3Approach}
          />
          <PpsrPresentationSlidesLate
            currentStep={currentStep}
            report={report}
            canReview={canReview}
            chartData={chartData}
            standardizationList={standardizationList}
            readAcrossList={readAcrossList}
            decision={decision}
            handleSaveDecision={handleSaveDecision}
          />
        </div>

        <div className="bg-surface border-t border-line px-6 py-4 flex items-center justify-between shrink-0">
          <Button
            type="button"
            variant="secondary"
            disabled={currentStep === 1}
            icon={ChevronLeft}
            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
          >
            Step {Math.max(1, currentStep - 1)}: {PPSR_PRESENTATION_STEPS[Math.max(0, currentStep - 2)].title.split('. ')[1]}
          </Button>

          <span className="text-sm font-semibold text-ink-muted hidden sm:inline tabular-nums">
            Slide {currentStep} / 8
          </span>

          <Button
            type="button"
            variant="primary"
            disabled={currentStep === 8}
            onClick={() => setCurrentStep(prev => Math.min(8, prev + 1))}
          >
            <span>Step {Math.min(8, currentStep + 1)}: {PPSR_PRESENTATION_STEPS[Math.min(7, currentStep)].title.split('. ')[1]}</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
