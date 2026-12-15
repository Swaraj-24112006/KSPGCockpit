import React, { useState, useEffect } from 'react';
import { PpsrReport, Kaizen, PpsrMeetingLog } from '../../types';
import PpsrPresentationMode from './PpsrPresentationMode';
import PpsrMonthlyAwards from './PPSRMonthlyAwards';
import PpsrReviewBoard from './PpsrReviewBoard';
import PpsrMyDrafts from './PpsrMyDrafts';
import PpsrSubmittedForms from './PpsrSubmittedForms';
import PpsrCoordinatorClosure from './PpsrCoordinatorClosure';
import PpsrDashboard from './PpsrDashboard';
import type { RoleCategory, PpsrSubTab } from '../../lib/rbac';
import { canAccessPpsrTab } from '../../lib/rbac';
import { Banner, Badge, Button, Card, PageHeader } from '../../ui';
import { cx } from '../../lib/cx';
import { Check, Save, FileEdit, ArrowRight } from 'lucide-react';
import { usePpsrWizardForm } from './hooks/usePpsrWizardForm';
import { usePpsrSystemMetrics } from './hooks/usePpsrSystemMetrics';
import { PpsrRegisterTab } from './components/system/PpsrRegisterTab';
import { PpsrFormStep1 } from './components/system/PpsrFormStep1';
import { PpsrFormStep2 } from './components/system/PpsrFormStep2';
import { PpsrFormStep3 } from './components/system/PpsrFormStep3';
import { PpsrFormStep4 } from './components/system/PpsrFormStep4';
import { PpsrFormStep5 } from './components/system/PpsrFormStep5';
import { PpsrSystemModals } from './components/system/PpsrSystemModals';

interface PpsrSystemProps {
  reports: PpsrReport[];
  kaizens?: Kaizen[];
  onAddReport: (data: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => Promise<boolean> | void;
  onCloseReport?: (id: string, closingDate: string, remarks?: string) => Promise<boolean> | void;
  onUpdateKaizen?: (id: string, data: Partial<Kaizen>) => void;
  activePpsrTab?: PpsrSubTab;
  setActivePpsrTab?: (tab: PpsrSubTab) => void;
  initialAction?: string | null;
  onClearInitialAction?: () => void;
  onInspectReport?: (report: PpsrReport) => void;
  meetings?: PpsrMeetingLog[];
  onAddMeeting?: (data: Partial<PpsrMeetingLog>) => void;
  userRole?: RoleCategory;
  drafts?: PpsrReport[];
  submittedReports?: PpsrReport[];
  onRefreshSubmitted?: () => Promise<void> | void;
  onSaveDraft?: (data: Partial<PpsrReport>) => Promise<boolean> | void;
  onUpdateDraft?: (id: string, data: Partial<PpsrReport>) => Promise<boolean> | void;
  onDeleteDraft?: (id: string) => void;
}

export default function PpsrSystem({
  reports,
  onAddReport,
  onUpdateReport,
  onCloseReport,
  activePpsrTab,
  setActivePpsrTab,
  initialAction,
  onClearInitialAction,
  onInspectReport,
  meetings,
  onAddMeeting,
  userRole = 'initiator',
  drafts = [],
  submittedReports = [],
  onRefreshSubmitted,
  onSaveDraft,
  onUpdateDraft,
  onDeleteDraft,
}: PpsrSystemProps) {
  const resolvedRole: RoleCategory = userRole || 'initiator';
  const defaultTab: PpsrSubTab = canAccessPpsrTab(resolvedRole, 'dashboard')
    ? 'dashboard'
    : resolvedRole === 'committee'
    ? 'meeting'
    : 'initiate';

  const [internalTab, setInternalTab] = useState<PpsrSubTab>(defaultTab);
  const currentTab = activePpsrTab || internalTab;

  const handleSetTab = (tab: PpsrSubTab) => {
    if (!canAccessPpsrTab(resolvedRole, tab)) return;
    setInternalTab(tab);
    if (setActivePpsrTab) setActivePpsrTab(tab);
  };

  useEffect(() => {
    if (!canAccessPpsrTab(resolvedRole, currentTab)) {
      const fallbackTab: PpsrSubTab = canAccessPpsrTab(resolvedRole, 'dashboard')
        ? 'dashboard'
        : resolvedRole === 'committee'
        ? 'meeting'
        : 'initiate';
      handleSetTab(fallbackTab);
    }
  }, [resolvedRole, currentTab]);

  const [selectedReport, setSelectedReport] = useState<PpsrReport | null>(null);
  const [presentingReport, setPresentingReport] = useState<PpsrReport | null>(null);

  useEffect(() => {
    if (!initialAction) return;
    if (initialAction === 'dashboard' || initialAction === 'board') {
      if (canAccessPpsrTab(resolvedRole, 'dashboard')) handleSetTab('dashboard');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'initiate-ppsr' || initialAction === 'initiate') {
      if (canAccessPpsrTab(resolvedRole, 'initiate')) handleSetTab('initiate');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'drafts') {
      if (canAccessPpsrTab(resolvedRole, 'drafts')) handleSetTab('drafts');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'submitted') {
      if (canAccessPpsrTab(resolvedRole, 'submitted')) handleSetTab('submitted');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'meeting' || initialAction === 'committee') {
      if (canAccessPpsrTab(resolvedRole, 'meeting')) handleSetTab('meeting');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'closure') {
      if (canAccessPpsrTab(resolvedRole, 'closure')) handleSetTab('closure');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'register') {
      if (canAccessPpsrTab(resolvedRole, 'register')) handleSetTab('register');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'cft-awards') {
      if (canAccessPpsrTab(resolvedRole, 'cft-awards')) handleSetTab('cft-awards');
      if (onClearInitialAction) onClearInitialAction();
    } else if (initialAction === 'presentation') {
      const target = selectedReport || reports[0] || null;
      if (target) setPresentingReport(target);
      if (onClearInitialAction) onClearInitialAction();
    }
  }, [initialAction, resolvedRole]);

  useEffect(() => {
    if (reports.length > 0 && !selectedReport) {
      setSelectedReport(reports[0]);
    }
  }, [reports, selectedReport]);

  const [searchQuery, setSearchQuery] = useState('');
  const [plantFilter, setPlantFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredReports = reports.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.ppsrNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.leadOwner || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlant = plantFilter === 'all' || (r.plant || '').toLowerCase().includes(plantFilter.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesPlant && matchesStatus;
  });

  const wizard = usePpsrWizardForm({
    resolvedRole, handleSetTab, onAddReport, onUpdateReport, onSaveDraft, onUpdateDraft
  });

  const metrics = usePpsrSystemMetrics(onUpdateReport, onAddMeeting);

  const fallbackTab: PpsrSubTab = canAccessPpsrTab(resolvedRole, 'dashboard')
    ? 'dashboard'
    : resolvedRole === 'committee'
    ? 'meeting'
    : 'initiate';

  const fallbackLabel = fallbackTab === 'dashboard'
    ? 'Overview dashboard'
    : fallbackTab === 'meeting'
    ? 'Committee review'
    : 'Initiate PPSR';

  return (
    <div
      className={cx(
        currentTab === 'dashboard' ? 'max-w-[1600px]' : 'max-w-7xl',
        'mx-auto px-3 sm:px-4 lg:px-6 py-4 space-y-4'
      )}
      id="ppsr-system-hub"
    >
      <PageHeader
        title="PPSR 8D problem solving"
        description="End-to-end 8D investigations, steering committee reviews, and plant savings tracking."
      />

      {!canAccessPpsrTab(resolvedRole, currentTab) && (
        <Banner
          tone="warn"
          title="Access restricted"
          action={
            <Button size="sm" variant="primary" onClick={() => handleSetTab(fallbackTab)}>
              Go to {fallbackLabel}
            </Button>
          }
        >
          Your current role (<strong className="font-semibold capitalize">{resolvedRole}</strong>) does not have access to this section.
        </Banner>
      )}

      {currentTab === 'dashboard' && canAccessPpsrTab(resolvedRole, 'dashboard') && (
        <PpsrDashboard
          reports={reports}
          selectedReport={selectedReport}
          onSelectReport={(r) => setSelectedReport(r)}
          onInspectReport={onInspectReport}
          onPresentReport={(r) => setPresentingReport(r)}
          onNavigateToTab={(tab) => handleSetTab(tab)}
        />
      )}

      {currentTab === 'cft-awards' && canAccessPpsrTab(resolvedRole, 'cft-awards') && (
        <PpsrMonthlyAwards
          ppsrReports={reports}
          onUpdatePpsrReport={onUpdateReport}
        />
      )}

      {currentTab === 'register' && canAccessPpsrTab(resolvedRole, 'register') && (
        <PpsrRegisterTab
          filteredReports={filteredReports}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          plantFilter={plantFilter}
          setPlantFilter={setPlantFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          setPresentingReport={setPresentingReport}
          onInspectReport={onInspectReport}
          setSelectedReport={setSelectedReport}
        />
      )}

      {currentTab === 'initiate' && canAccessPpsrTab(resolvedRole, 'initiate') && (
        <form onSubmit={wizard.handleFormSubmit} className="max-w-4xl mx-auto" id="ppsr-initiate-form-wizard">
          <Card className="space-y-4 text-left">
            {wizard.editingDraftId && (
              <Banner
                tone="warn"
                action={
                  <Button size="sm" variant="ghost" onClick={() => wizard.resetFormState()}>
                    Discard draft
                  </Button>
                }
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileEdit className="w-3.5 h-3.5 shrink-0" />
                  <span>Continuing draft: <strong className="font-semibold">{wizard.title || 'Untitled draft'}</strong></span>
                </span>
              </Banner>
            )}

            <div className="border-b border-line pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  {wizard.editingDraftId ? 'Continue PPSR draft' : 'Initiate PPSR report'}
                </h2>
                <p className="text-xs text-ink-muted">8D problem-solving workflow wizard</p>
              </div>
              <Badge tone="info">Step {wizard.formStep} of 5</Badge>
            </div>

            <div className="bg-sunken/50 border border-line rounded-md p-2 flex items-center justify-between gap-2 overflow-x-auto select-none">
              {[
                { num: 1, title: '1. Problem & facts' },
                { num: 2, title: '2. Containment' },
                { num: 3, title: '3. Root causes' },
                { num: 4, title: '4. Action plan' },
                { num: 5, title: '5. Standardization' }
              ].map((step) => {
                const isPassed = wizard.formStep > step.num;
                const isActive = wizard.formStep === step.num;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => wizard.setFormStep(step.num)}
                    className={cx(
                      'flex items-center gap-2 px-2.5 py-1.5 rounded-md min-w-[130px] shrink-0 cursor-pointer transition-colors text-left',
                      isActive ? 'bg-brand-tint text-brand-ink' : 'hover:bg-sunken text-ink-muted'
                    )}
                  >
                    <div
                      className={cx(
                        'w-5 h-5 rounded-full flex items-center justify-center text-xs font-semibold shrink-0',
                        isPassed
                          ? 'bg-ok text-white'
                          : isActive
                          ? 'bg-brand text-white'
                          : 'bg-sunken text-ink-muted border border-line'
                      )}
                    >
                      {isPassed ? <Check className="w-3 h-3" /> : step.num}
                    </div>
                    <span className={cx('text-xs whitespace-nowrap', isActive ? 'font-semibold' : 'font-medium')}>
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {wizard.formStep === 1 && <PpsrFormStep1 {...wizard} />}
            {wizard.formStep === 2 && (
              <PpsrFormStep2
                containmentActions={wizard.containmentActions}
                setContainmentActions={wizard.setContainmentActions}
                handleAddContainmentRow={wizard.handleAddContainmentRow}
              />
            )}
            {wizard.formStep === 3 && <PpsrFormStep3 {...wizard} />}
            {wizard.formStep === 4 && <PpsrFormStep4 {...wizard} />}
            {wizard.formStep === 5 && <PpsrFormStep5 {...wizard} />}

            <div className="flex justify-between items-center border-t border-line pt-4 mt-4 gap-4">
              <Button
                variant="secondary"
                onClick={() => {
                  if (wizard.formStep > 1) {
                    wizard.setFormStep(wizard.formStep - 1);
                  } else if (canAccessPpsrTab(resolvedRole, 'submitted')) {
                    handleSetTab('submitted');
                  } else if (canAccessPpsrTab(resolvedRole, 'register')) {
                    handleSetTab('register');
                  } else {
                    handleSetTab('dashboard');
                  }
                }}
              >
                {wizard.formStep === 1 ? 'Cancel form' : 'Previous step'}
              </Button>

              <div className="flex items-center gap-2">
                {onSaveDraft && (
                  <Button variant="secondary" icon={Save} onClick={wizard.handleSaveDraft}>
                    {wizard.editingDraftId ? 'Update draft' : 'Save draft'}
                  </Button>
                )}

                {wizard.formStep < 5 ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      if (wizard.formStep === 1) {
                        if (!wizard.title) {
                          alert('Problem/Project Title is required.');
                          return;
                        }
                        if (!wizard.problemStatement) {
                          alert('Detailed Problem Statement is required.');
                          return;
                        }
                      }
                      wizard.setFormStep(wizard.formStep + 1);
                    }}
                  >
                    <span>Next step</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button type="submit" variant="primary">
                    {wizard.editingDraftId ? 'Submit draft' : 'Compile & initiate 8D report'}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </form>
      )}

      {currentTab === 'drafts' && canAccessPpsrTab(resolvedRole, 'drafts') && (
        <PpsrMyDrafts
          drafts={drafts}
          onContinueEditing={wizard.handleContinueEditing}
          onDeleteDraft={(id) => onDeleteDraft?.(id)}
          onStartNew={() => {
            wizard.resetFormState();
            handleSetTab('initiate');
          }}
        />
      )}

      {currentTab === 'submitted' && canAccessPpsrTab(resolvedRole, 'submitted') && (
        <PpsrSubmittedForms
          submittedReports={submittedReports}
          draftsCount={drafts.length}
          onInspectReport={onInspectReport}
          onPresentReport={(r) => setPresentingReport(r)}
          onRefresh={onRefreshSubmitted}
          onOpenDrafts={() => handleSetTab('drafts')}
          onStartNew={() => {
            wizard.resetFormState();
            handleSetTab('initiate');
          }}
        />
      )}

      {currentTab === 'meeting' && canAccessPpsrTab(resolvedRole, 'meeting') && (
        <PpsrReviewBoard
          reports={reports}
          onUpdateReport={onUpdateReport}
          onInspectReport={onInspectReport}
          meetings={meetings}
          onAddMeeting={onAddMeeting}
        />
      )}

      {currentTab === 'closure' && canAccessPpsrTab(resolvedRole, 'closure') && (
        <PpsrCoordinatorClosure
          reports={reports}
          onCloseReport={onCloseReport}
          onInspectReport={onInspectReport}
          onPresentReport={(r) => setPresentingReport(r)}
        />
      )}

      <PpsrSystemModals reports={reports} {...metrics} />

      {presentingReport && (
        <PpsrPresentationMode
          report={presentingReport}
          canReview={canAccessPpsrTab(resolvedRole, 'meeting')}
          onClose={() => setPresentingReport(null)}
          onUpdateReport={onUpdateReport}
          onOpenEditMode={(report) => metrics.handleStartEditingReport(report)}
        />
      )}
    </div>
  );
}
