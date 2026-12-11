import React, { useState, useEffect } from 'react';
import { PpsrReport, Kaizen, PpsrMeetingLog } from '../../types';
import PpsrPresentationMode from './PpsrPresentationMode';
import PpsrMonthlyAwards from './PPSRMonthlyAwards';
import PpsrReviewBoard from './PpsrReviewBoard';
import PpsrMyDrafts from './PpsrMyDrafts';
import PpsrDashboard from './PpsrDashboard';
import type { RoleCategory, PpsrSubTab } from '../../lib/rbac';
import { canAccessPpsrTab } from '../../lib/rbac';
import { Button, PageHeader } from '../../ui';
import {
  Compass,
  Users,
  AlertTriangle,
  PlusCircle,
  ClipboardList,
  Trophy,
  Save,
  FileEdit,
  BarChart3
} from 'lucide-react';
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
  onAddReport: (data: Partial<PpsrReport>) => void;
  onUpdateReport: (id: string, data: Partial<PpsrReport>) => void;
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
  onSaveDraft?: (data: Partial<PpsrReport>) => void;
  onUpdateDraft?: (id: string, data: Partial<PpsrReport>) => void;
  onDeleteDraft?: (id: string) => void;
}

export default function PpsrSystem({
  reports,
  onAddReport,
  onUpdateReport,
  activePpsrTab,
  setActivePpsrTab,
  initialAction,
  onClearInitialAction,
  onInspectReport,
  meetings,
  onAddMeeting,
  userRole = 'initiator',
  drafts = [],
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
    } else if (initialAction === 'meeting' || initialAction === 'committee') {
      if (canAccessPpsrTab(resolvedRole, 'meeting')) handleSetTab('meeting');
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

  return (
    <div
      className={`${currentTab === 'dashboard' ? 'max-w-[1600px]' : 'max-w-7xl'} mx-auto px-3 sm:px-4 lg:px-6 py-4 space-y-3.5`}
      id="ppsr-system-hub"
    >
      <PageHeader
        title="PPSR 8D Problem Solving"
        actions={
          canAccessPpsrTab(resolvedRole, 'initiate') && currentTab !== 'initiate' ? (
            <Button variant="primary" size="sm" onClick={() => handleSetTab('initiate')}>
              Initiate 8D report
            </Button>
          ) : undefined
        }
      />

      {/* PPSR Workflow Sub-Tabs Navigation */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-1 shadow-2xs flex items-center justify-between gap-1 overflow-x-auto select-none">
        <div className="flex items-center gap-1 min-w-max">
          {canAccessPpsrTab(resolvedRole, 'dashboard') && (
            <button
              id="tab-ppsr-dashboard"
              onClick={() => handleSetTab('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                currentTab === 'dashboard'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              0. Overview Dashboard
            </button>
          )}

          {canAccessPpsrTab(resolvedRole, 'initiate') && (
            <button
              id="tab-ppsr-initiate"
              onClick={() => handleSetTab('initiate')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentTab === 'initiate'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <PlusCircle className="w-3.5 h-3.5 shrink-0 text-violet-300" />
              <span>1. Initiate PPSR</span>
            </button>
          )}

          {canAccessPpsrTab(resolvedRole, 'drafts') && (
            <button
              id="tab-ppsr-drafts"
              onClick={() => handleSetTab('drafts')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentTab === 'drafts'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <FileEdit className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span>My Drafts</span>
              {drafts.length > 0 && (
                <span className={`text-xs px-1.5 py-0.2 rounded-full font-mono font-bold ${currentTab === 'drafts' ? 'bg-amber-700 text-amber-100' : 'bg-amber-100 text-amber-700'
                  }`}>
                  {drafts.length}
                </span>
              )}
            </button>
          )}

          {canAccessPpsrTab(resolvedRole, 'meeting') && (
            <button
              id="tab-ppsr-meeting"
              onClick={() => handleSetTab('meeting')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentTab === 'meeting'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
              <span>2. Committee Review</span>
              {meetings && meetings.length > 0 && (
                <span className={`text-xs px-1.5 py-0.2 rounded-full font-mono font-bold ${currentTab === 'meeting' ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-700'
                  }`}>
                  {meetings.length}
                </span>
              )}
            </button>
          )}

          {canAccessPpsrTab(resolvedRole, 'cft-awards') && (
            <button
              id="tab-ppsr-awards"
              onClick={() => handleSetTab('cft-awards')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentTab === 'cft-awards'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-200" />
              <span>3. Monthly Awards</span>
            </button>
          )}

          {canAccessPpsrTab(resolvedRole, 'register') && (
            <button
              id="tab-ppsr-register"
              onClick={() => handleSetTab('register')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${currentTab === 'register'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0 text-blue-300" />
              <span>4. PPSR Register</span>
              <span className={`text-xs px-1.5 py-0.2 rounded-full font-mono font-bold ${currentTab === 'register' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
                }`}>
                {reports.length}
              </span>
            </button>
          )}
        </div>

        <div className="hidden lg:flex items-center space-x-2 px-3 text-xs font-mono text-slate-400">
          <Compass className="w-3.5 h-3.5 text-violet-500" />
          <span>8D Problem Solving Lifecycle</span>
        </div>
      </div>

      {!canAccessPpsrTab(resolvedRole, currentTab) && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-8 text-center max-w-lg mx-auto my-8">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Access Restricted</h3>
          <p className="text-xs text-slate-600 mt-1">
            Your current role (<strong className="capitalize">{resolvedRole}</strong>) does not have access to this section.
          </p>
          <button
            onClick={() => handleSetTab(canAccessPpsrTab(resolvedRole, 'dashboard') ? 'dashboard' : resolvedRole === 'committee' ? 'meeting' : 'initiate')}
            className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition"
          >
            Go to {canAccessPpsrTab(resolvedRole, 'dashboard') ? 'Overview Dashboard' : resolvedRole === 'committee' ? 'Committee Review' : 'Initiate PPSR'}
          </button>
        </div>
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
        <form onSubmit={wizard.handleFormSubmit} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 max-w-4xl mx-auto text-left" id="ppsr-initiate-form-wizard">
          {wizard.editingDraftId && (
            <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              <div className="flex items-center space-x-2 text-xs text-amber-800 font-medium">
                <FileEdit className="w-4 h-4 text-amber-600" />
                <span>Continuing draft â€” <strong>{wizard.title || 'Untitled Draft'}</strong></span>
              </div>
              <button
                type="button"
                onClick={() => wizard.resetFormState()}
                className="text-xs text-amber-600 hover:text-amber-800 font-bold uppercase font-mono"
              >
                âœ• Discard &amp; Start New
              </button>
            </div>
          )}

          <div className="border-b pb-2 flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-black text-slate-800 uppercase tracking-tight">
                ðŸ§  {wizard.editingDraftId ? 'Continue PPSR Draft' : 'Initiate PPSR Report'}
              </span>
              <span className="text-xs text-slate-400 font-mono hidden sm:inline">
                8D Problem Solving Wizard
              </span>
            </div>
            <div className="bg-violet-50 text-violet-700 border border-violet-200 px-2 py-0.5 rounded text-xs font-black uppercase font-mono tracking-wider shrink-0">
              Step {wizard.formStep} / 5
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 flex items-center justify-between gap-2 overflow-x-auto select-none">
            {[
              { num: 1, title: "1. Problem & Facts", desc: "Symptoms & IS/NOT" },
              { num: 2, title: "2. Containment", desc: "Short-term" },
              { num: 3, title: "3. Root Causes", desc: "Ishikawa & PSQ" },
              { num: 4, title: "4. Action Plan", desc: "Fixes & Evidence" },
              { num: 5, title: "5. Standardization", desc: "Control & Sign-off" }
            ].map((step) => {
              const isPassed = wizard.formStep > step.num;
              const isActive = wizard.formStep === step.num;
              return (
                <div
                  key={step.num}
                  onClick={() => wizard.setFormStep(step.num)}
                  className="flex items-center space-x-1.5 min-w-[120px] shrink-0 cursor-pointer hover:opacity-95"
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black transition-all ${isPassed ? 'bg-emerald-600 text-white' :
                    isActive ? 'bg-violet-600 text-white shadow-xs ring-2 ring-violet-200' :
                      'bg-slate-200 text-slate-500'
                    }`}>
                    {isPassed ? "âœ“" : step.num}
                  </div>
                  <div>
                    <div className={`text-xs font-black uppercase tracking-tight leading-none ${isActive ? 'text-violet-600' : isPassed ? 'text-emerald-700' : 'text-slate-500'
                      }`}>
                      {step.title}
                    </div>
                  </div>
                </div>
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

          <div className="flex justify-between items-center border-t pt-6 mt-4 gap-4 select-none">
            <button
              type="button"
              onClick={() => {
                if (wizard.formStep > 1) {
                  wizard.setFormStep(wizard.formStep - 1);
                } else {
                  handleSetTab('register');
                }
              }}
              className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-5 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider transition"
            >
              {wizard.formStep === 1 ? "Cancel Form" : "Back Step"}
            </button>

            <div className="flex items-center space-x-2">
              {onSaveDraft && (
                <button
                  type="button"
                  onClick={wizard.handleSaveDraft}
                  className="flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider shadow-md shadow-amber-100 transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{wizard.editingDraftId ? 'Update Draft' : 'Save Draft'}</span>
                </button>
              )}

              {wizard.formStep < 5 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (wizard.formStep === 1) {
                      if (!wizard.title) {
                        alert("Problem/Project Title is required.");
                        return;
                      }
                      if (!wizard.problemStatement) {
                        alert("Detailed Problem Statement is required.");
                        return;
                      }
                    }
                    wizard.setFormStep(wizard.formStep + 1);
                  }}
                  className="bg-violet-600 hover:bg-violet-700 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider shadow-md shadow-violet-100 transition"
                >
                  Next Step &rarr;
                </button>
              ) : (
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-2.5 rounded-xl text-xs font-black uppercase font-mono tracking-wider shadow-md shadow-emerald-100 transition"
                >
                  {wizard.editingDraftId ? 'âœ… Submit Draft' : 'Compile & Initiate BE Standard'}
                </button>
              )}
            </div>
          </div>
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

      {currentTab === 'meeting' && canAccessPpsrTab(resolvedRole, 'meeting') && (
        <PpsrReviewBoard
          reports={reports}
          onUpdateReport={onUpdateReport}
          onInspectReport={onInspectReport}
          meetings={meetings}
          onAddMeeting={onAddMeeting}
        />
      )}

      <PpsrSystemModals reports={reports} {...metrics} />

      {presentingReport && (
        <PpsrPresentationMode
          report={presentingReport}
          onClose={() => setPresentingReport(null)}
          onUpdateReport={onUpdateReport}
          onOpenEditMode={(report) => metrics.handleStartEditingReport(report)}
        />
      )}
    </div>
  );
}
