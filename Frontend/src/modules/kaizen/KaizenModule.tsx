import React, { useEffect, useRef } from 'react';
import Dashboard from './dashboard/Dashboard';
import KaizenSheetForm from './KaizenSheetForm';
import KaizenReviewBoard from './KaizenReviewBoard';
import KaizenSpreadsheet from './KaizenSpreadsheet';
import CftMonthlyAwards from '../cft/CftMonthlyAwards';
import OpenImpactTracker from './OpenImpactTracker';
import KaizenProcessFlowchart from './KaizenProcessFlowchart';
import MyDrafts from './MyDrafts';
import SubmittedForms from './SubmittedForms';
import AccessDenied from '../../shared/components/AccessDenied';
import { Card, PageHeader, Tabs, type TabItem } from '../../ui';
import { Kaizen, PpsrReport, OpenImpactAction } from '../../types';
import { RoleCategory, KaizenSubTab, canAccessTab } from '../../lib/rbac';

interface KaizenModuleProps {
  activeTab: KaizenSubTab;
  setActiveTab: (tab: KaizenSubTab) => void;
  kaizens: Kaizen[];
  drafts: Kaizen[];
  myKaizens: Kaizen[];
  editingDraft: Kaizen | null;
  setEditingDraft: (draft: Kaizen | null) => void;
  ppsrReports: PpsrReport[];
  impactActions: OpenImpactAction[];
  userRole?: RoleCategory;
  onAddKaizen: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSaveDraft: (draft: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onSubmitKaizen: (kaizen: Partial<Kaizen> & { photoBeforeFile?: File; photoAfterFile?: File }) => void;
  onDeleteDraft: (id: string) => void;
  onUpdateKaizen: (id: string, updatedFields: Partial<Kaizen>) => void;
  onAddImpactAction: (action: Partial<OpenImpactAction>) => void;
  onUpdateImpactAction: (id: string, updates: Partial<OpenImpactAction>) => void;
  onDeleteImpactAction: (id: string) => void;
  onUpdatePpsrReport: (id: string, updatedFields: Partial<PpsrReport>) => void;
  onSelectKaizen: (kaizen: Kaizen) => void;
}

export default function KaizenModule({
  activeTab,
  setActiveTab,
  kaizens,
  drafts,
  myKaizens,
  editingDraft,
  setEditingDraft,
  ppsrReports,
  impactActions,
  userRole = 'initiator',
  onAddKaizen,
  onSaveDraft,
  onSubmitKaizen,
  onDeleteDraft,
  onUpdateKaizen,
  onAddImpactAction,
  onUpdateImpactAction,
  onDeleteImpactAction,
  onUpdatePpsrReport,
  onSelectKaizen,
}: KaizenModuleProps) {
  const prevTabRef = useRef<KaizenSubTab>(activeTab);

  useEffect(() => {
    if (prevTabRef.current === 'form' && activeTab !== 'form' && editingDraft) {
      setEditingDraft(null);
    }
    prevTabRef.current = activeTab;
  }, [activeTab, editingDraft, setEditingDraft]);

  if (!canAccessTab(userRole, 'kaizen', activeTab)) {
    const tabLabels: Record<string, string> = {
      form: 'Raise Kaizen form',
      drafts: 'My drafts',
      submitted: 'Submitted forms',
      committee: 'Committee review',
      'impact-tracker': 'Impact point & closure',
      list: 'Master tracker',
    };
    return (
      <AccessDenied
        userRole={userRole}
        attemptedSection={tabLabels[activeTab] || activeTab}
        onNavigateHome={() => setActiveTab('dashboard')}
        onNavigateKaizen={() => setActiveTab('dashboard')}
      />
    );
  }

  const allTabs: (TabItem & { visible: boolean })[] = [
    { id: 'dashboard', label: 'Dashboard', visible: canAccessTab(userRole, 'kaizen', 'dashboard') },
    { id: 'form', label: 'Raise Kaizen form', visible: canAccessTab(userRole, 'kaizen', 'form') },
    { id: 'drafts', label: 'My drafts', count: drafts.length, visible: canAccessTab(userRole, 'kaizen', 'drafts') },
    { id: 'submitted', label: 'Submitted forms', count: myKaizens.length, visible: canAccessTab(userRole, 'kaizen', 'submitted') },
    { id: 'committee', label: 'Committee review', visible: canAccessTab(userRole, 'kaizen', 'committee') },
    { id: 'list', label: 'Master tracker', visible: canAccessTab(userRole, 'kaizen', 'list') },
    { id: 'impact-tracker', label: 'Impact tracker', visible: canAccessTab(userRole, 'kaizen', 'impact-tracker') },
    { id: 'process-flowchart', label: 'Flowchart & standards', visible: canAccessTab(userRole, 'kaizen', 'process-flowchart') },
  ];
  const visibleTabs = allTabs.filter((t) => t.visible);

  return (
    <div className="space-y-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-2">
        <PageHeader
          title="Kaizen tracker"
          description="Continuous improvement sheets, draft management, and workflow status tracking."
        />
        <Tabs
          tabs={visibleTabs}
          value={activeTab}
          onChange={(tabId) => {
            if (tabId === 'form') {
              setEditingDraft(null);
            }
            setActiveTab(tabId as KaizenSubTab);
          }}
        />
      </div>

      {activeTab === 'dashboard' && (
        <Dashboard
          kaizens={kaizens}
          onSelectKaizen={onSelectKaizen}
          userRole={userRole}
          onNavigateToTab={(tab) => {
            if (canAccessTab(userRole, 'kaizen', tab as any)) {
              if (tab === 'form') {
                setEditingDraft(null);
              }
              setActiveTab(tab as any);
            }
          }}
        />
      )}

      {activeTab === 'drafts' && (
        <MyDrafts
          drafts={drafts}
          onContinueEditing={(draft) => {
            setEditingDraft(draft);
            setActiveTab('form');
          }}
          onDeleteDraft={onDeleteDraft}
          onStartNew={() => {
            setEditingDraft(null);
            setActiveTab('form');
          }}
        />
      )}

      {activeTab === 'submitted' && (
        <SubmittedForms
          submittedKaizens={myKaizens}
          draftsCount={drafts.length}
          onInspectKaizen={onSelectKaizen}
          onContinueRework={(kaizen) => {
            setEditingDraft(kaizen);
            setActiveTab('form');
          }}
          onStartNew={() => {
            setEditingDraft(null);
            setActiveTab('form');
          }}
          onOpenDrafts={() => setActiveTab('drafts')}
        />
      )}

      {activeTab === 'list' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
          <Card padding="md">
            <h2 className="text-sm font-semibold text-ink mb-1">
              Kaizen spreadsheet register
            </h2>
            <p className="text-xs text-ink-muted">
              Click any row to inspect, print, or review its complete Kaizen sheet.
            </p>
          </Card>
          <KaizenSpreadsheet
            kaizens={kaizens}
            onSelectKaizen={onSelectKaizen}
            onUpdateKaizen={onUpdateKaizen}
          />
        </div>
      )}

      {activeTab === 'form' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <KaizenSheetForm
            initialData={editingDraft}
            onAddKaizen={onAddKaizen}
            onSaveDraft={onSaveDraft}
            onSubmitKaizen={onSubmitKaizen}
            onCancel={() => {
              setEditingDraft(null);
              setActiveTab('dashboard');
            }}
          />
        </div>
      )}

      {activeTab === 'committee' && (
        <KaizenReviewBoard
          kaizens={kaizens}
          onUpdateKaizen={onUpdateKaizen}
        />
      )}

      {activeTab === 'cft-awards' && (
        <CftMonthlyAwards
          kaizens={kaizens}
          ppsrReports={ppsrReports}
          onUpdateKaizen={onUpdateKaizen}
          onUpdatePpsrReport={onUpdatePpsrReport}
        />
      )}

      {activeTab === 'impact-tracker' && (
        <OpenImpactTracker
          impactActions={impactActions}
          kaizens={kaizens}
          onAddImpactAction={onAddImpactAction}
          onUpdateImpactAction={onUpdateImpactAction}
          onDeleteImpactAction={onDeleteImpactAction}
        />
      )}

      {activeTab === 'process-flowchart' && (
        <KaizenProcessFlowchart />
      )}
    </div>
  );
}
