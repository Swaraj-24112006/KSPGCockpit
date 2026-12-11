import React, { useState, useEffect } from 'react';
import { PpsrReport, PpsrCommitteeFeedback } from '../../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PpsrPresentationSidebar, PPSR_PRESENTATION_STEPS } from './components/presentation/PpsrPresentationSidebar';
import { PpsrPresentationSlidesEarly } from './components/presentation/PpsrPresentationSlidesEarly';
import { PpsrPresentationSlidesLate } from './components/presentation/PpsrPresentationSlidesLate';

interface PpsrPresentationModeProps {
  report: PpsrReport;
  onClose: () => void;
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => void;
  onOpenEditMode?: (report: PpsrReport) => void;
}

export default function PpsrPresentationMode({
  report,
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
    onUpdateReport(report.id, {
      committeeDecision: newDecision,
      committeeDecisionDate: localToday,
      status: newDecision === 'Approved' ? 'Closed' : 'In-Progress',
      ...(newDecision === 'Approved' ? { closingDate: localToday } : { closingDate: '' })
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
    <div className="fixed inset-0 bg-slate-100 text-slate-900 z-[9999] flex flex-col md:flex-row overflow-hidden animate-fade-in font-sans">
      <PpsrPresentationSidebar
        report={report}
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

      <div className="flex-1 flex flex-col overflow-hidden bg-slate-100">
        <div className="bg-white border-b border-slate-300 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-black font-mono text-indigo-700 bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 rounded-md uppercase tracking-wider">
                STEP 0{currentStep} OF 8
              </span>
              <span className="text-xs font-mono font-bold text-slate-500">
                PPSR Methodology Presentation
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              {PPSR_PRESENTATION_STEPS[currentStep - 1].title}
            </h1>
            <p className="text-sm font-medium text-slate-600 mt-0.5">
              {PPSR_PRESENTATION_STEPS[currentStep - 1].subtitle}
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              className="px-4 py-2 bg-white hover:bg-slate-100 active:scale-95 disabled:opacity-40 rounded-xl text-slate-800 border border-slate-300 font-bold text-sm transition cursor-pointer flex items-center space-x-2 shadow-xs"
            >
              <ChevronLeft className="w-5 h-5 text-indigo-600" />
              <span>Previous Step</span>
            </button>

            <button
              type="button"
              disabled={currentStep === 8}
              onClick={() => setCurrentStep(prev => Math.min(8, prev + 1))}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 rounded-xl text-white font-black text-sm transition cursor-pointer flex items-center space-x-2 shadow-md shadow-indigo-200"
            >
              <span>Next Step</span>
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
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
            chartData={chartData}
            standardizationList={standardizationList}
            readAcrossList={readAcrossList}
            decision={decision}
            handleSaveDecision={handleSaveDecision}
          />
        </div>

        <div className="bg-white border-t border-slate-300 px-6 py-4 flex items-center justify-between shrink-0 shadow-lg">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-30 rounded-xl text-slate-800 font-bold text-sm transition cursor-pointer flex items-center space-x-2 border border-slate-300"
          >
            <ChevronLeft className="w-5 h-5 text-indigo-600" />
            <span>Step {Math.max(1, currentStep - 1)}: {PPSR_PRESENTATION_STEPS[Math.max(0, currentStep - 2)].title.split('. ')[1]}</span>
          </button>

          <span className="text-sm font-mono font-black text-slate-700 hidden sm:inline">
            Slide {currentStep} / 8
          </span>

          <button
            type="button"
            disabled={currentStep === 8}
            onClick={() => setCurrentStep(prev => Math.min(8, prev + 1))}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-30 rounded-xl text-white font-black text-sm transition cursor-pointer flex items-center space-x-2 shadow-md shadow-indigo-200"
          >
            <span>Step {Math.min(8, currentStep + 1)}: {PPSR_PRESENTATION_STEPS[Math.min(7, currentStep)].title.split('. ')[1]}</span>
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
