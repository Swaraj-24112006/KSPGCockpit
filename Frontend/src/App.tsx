import { Suspense, lazy, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import PpsrSheetInspect from './modules/ppsr/PpsrSheetInspect';
import KaizenInspectModal from './modules/kaizen/KaizenInspectModal';
import AccessDeniedModal from './shared/components/AccessDeniedModal';
import AppShell from './shell/AppShell';
import ModuleGuard, { type GuardedModule } from './shell/ModuleGuard';
import { SfcProvider, useSfc } from './shell/SfcContext';
import { getUser, logout as authLogout } from './lib/auth';
import {
  canAccessPpsrTab,
  canAccessTab,
  getModuleFriendlyName,
  getUserModuleRole,
  hasModuleAccess,
  type KaizenSubTab,
  type PpsrSubTab,
  type RoleCategory,
} from './lib/rbac';

const SfcDashboard = lazy(() => import('./modules/sfc/SfcDashboard'));
const KaizenModule = lazy(() => import('./modules/kaizen/KaizenModule'));
const RedFlagModule = lazy(() => import('./modules/redflag/RedFlagModule'));
const FiveSModule = lazy(() => import('./modules/fiveS/FiveSModule'));
const SafetyModule = lazy(() => import('./modules/safety/SafetyModule'));
const PpsrModule = lazy(() => import('./modules/ppsr/PpsrModule'));
const CftAwardsModule = lazy(() => import('./modules/cft/CftAwardsModule'));

const VALID_MODULES = ['global-dashboard', 'kaizen', 'redflag', 'fives', 'safety', 'ppsr', 'cft-awards'] as const;

function SfcWorkspace() {
  const navigate = useNavigate();
  const { module: rawModule, tab: rawTab } = useParams<{ module?: string; tab?: string }>();
  const [searchParams] = useSearchParams();
  const [deniedModal, setDeniedModal] = useState<{ moduleName: string } | null>(null);
  const sfc = useSfc();

  const activeModule = (VALID_MODULES as readonly string[]).includes(rawModule || '')
    ? (rawModule as (typeof VALID_MODULES)[number])
    : 'global-dashboard';

  const effectiveUser = getUser();
  const kaizenRole: RoleCategory = getUserModuleRole(effectiveUser, 'kaizen');
  const ppsrRole: RoleCategory = getUserModuleRole(effectiveUser, 'ppsr');

  const activeTab: KaizenSubTab =
    activeModule === 'kaizen' && rawTab && canAccessTab(kaizenRole, 'kaizen', rawTab as KaizenSubTab)
      ? (rawTab as KaizenSubTab)
      : 'dashboard';

  const defaultPpsrTab: PpsrSubTab = canAccessPpsrTab(ppsrRole, 'dashboard')
    ? 'dashboard'
    : ppsrRole === 'committee'
      ? 'meeting'
      : 'initiate';
  const activePpsrTab: PpsrSubTab =
    activeModule === 'ppsr' && rawTab && canAccessPpsrTab(ppsrRole, rawTab as PpsrSubTab)
      ? (rawTab as PpsrSubTab)
      : defaultPpsrTab;

  const actionParam = searchParams.get('action');

  useEffect(() => {
    if (activeModule === 'kaizen' && rawTab && !canAccessTab(kaizenRole, 'kaizen', rawTab as KaizenSubTab)) {
      navigate('/sfc/kaizen/dashboard', { replace: true });
    }
  }, [activeModule, rawTab, kaizenRole, navigate]);

  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };

  const navigateModule = (mod: string, subAction?: string) => {
    if (mod !== 'global-dashboard' && effectiveUser && !hasModuleAccess(effectiveUser, mod)) {
      setDeniedModal({ moduleName: getModuleFriendlyName(mod) });
      return;
    }
    if (mod === 'kaizen') navigate(`/sfc/kaizen/${subAction || 'dashboard'}`);
    else if (mod === 'ppsr') navigate(`/sfc/ppsr/${subAction || defaultPpsrTab}${subAction ? `?action=${encodeURIComponent(subAction)}` : ''}`);
    else if (subAction) navigate(`/sfc/${mod}?action=${encodeURIComponent(subAction)}`);
    else navigate(`/sfc/${mod}`);
  };

  if (activeModule === 'global-dashboard') {
    return (
      <ModuleGuard module="global-dashboard">
        <AppShell onAccessDenied={(moduleName) => setDeniedModal({ moduleName })}>
          {sfc.isLoading ? (
            <div className="p-8 text-center text-sm text-ink-muted">Loading SFC workspace...</div>
          ) : (
            <Suspense fallback={<div className="p-8 text-center text-sm text-ink-muted">Loading module...</div>}>
              <SfcDashboard
                currentUser={effectiveUser}
                kaizens={sfc.kaizens}
                redFlags={sfc.redFlags}
                fiveSAudits={sfc.fiveSAudits}
                safetyIncidents={sfc.safetyIncidents}
                ppsrReports={sfc.ppsrReports}
                onNavigateToModule={navigateModule}
                onBackToLanding={() => navigate('/')}
                onLogout={handleLogout}
                onNavigateToSuperadmin={() => navigate('/admin')}
              />
            </Suspense>
          )}
          <AccessDeniedModal isOpen={Boolean(deniedModal)} moduleName={deniedModal?.moduleName || ''} onClose={() => setDeniedModal(null)} />
        </AppShell>
      </ModuleGuard>
    );
  }

  return (
    <ModuleGuard module={activeModule as GuardedModule}>
      <AppShell onAccessDenied={(moduleName) => setDeniedModal({ moduleName })}>
        <Suspense fallback={<div className="p-8 text-center text-sm text-ink-muted">Loading module...</div>}>
          {activeModule === 'kaizen' && (
            <KaizenModule
              activeTab={activeTab} setActiveTab={(t) => navigate(`/sfc/kaizen/${t}`)}
              kaizens={sfc.kaizens} drafts={sfc.drafts} myKaizens={sfc.myKaizens} editingDraft={sfc.editingDraft} setEditingDraft={sfc.setEditingDraft}
              ppsrReports={sfc.ppsrReports} impactActions={sfc.impactActions} userRole={kaizenRole}
              onAddKaizen={sfc.handleSubmitKaizen} onSaveDraft={sfc.handleSaveDraft} onSubmitKaizen={sfc.handleSubmitKaizen}
              onDeleteDraft={sfc.handleDeleteDraft} onUpdateKaizen={sfc.handleUpdateKaizen}
              onAddImpactAction={sfc.handleAddImpactAction} onUpdateImpactAction={sfc.handleUpdateImpactAction}
              onDeleteImpactAction={sfc.handleDeleteImpactAction} onUpdatePpsrReport={sfc.handleUpdatePpsrReport}
              onSelectKaizen={sfc.setInspectKaizen}
            />
          )}
          {activeModule === 'redflag' && (
            <RedFlagModule
              redFlags={sfc.redFlags} onAddRedFlag={sfc.handleAddRedFlag} onUpdateRedFlag={sfc.handleUpdateRedFlag}
              onFlagListChanged={sfc.setRedFlags} onNavigateToModule={(mod) => navigateModule(mod)}
              currentPersona={sfc.persona} userRole={getUserModuleRole(effectiveUser, 'redflag')}
              initialAction={actionParam}
            />
          )}
          {activeModule === 'fives' && (
            <FiveSModule audits={sfc.fiveSAudits} onAddAudit={sfc.handleAddFiveSAudit} initialAction={actionParam} />
          )}
          {activeModule === 'safety' && (
            <SafetyModule
              incidents={sfc.safetyIncidents} onAddIncident={sfc.handleAddSafetyIncident} onUpdateIncident={sfc.handleUpdateSafetyIncident}
              initialAction={actionParam}
              userRole={getUserModuleRole(effectiveUser, 'safety')} onNavigateToModule={(mod, sub) => navigateModule(mod, sub)}
            />
          )}
          {activeModule === 'ppsr' && (
            <PpsrModule
              reports={sfc.ppsrReports} kaizens={sfc.kaizens} userRole={ppsrRole} activePpsrTab={activePpsrTab}
              setActivePpsrTab={(t) => navigate(`/sfc/ppsr/${t}`)} onAddReport={sfc.handleAddPpsrReport}
              onUpdateReport={sfc.handleUpdatePpsrReport} onCloseReport={sfc.handleClosePpsrReport} onUpdateKaizen={sfc.handleUpdateKaizen}
              initialAction={actionParam} onInspectReport={sfc.setInspectPpsr}
              meetings={sfc.ppsrMeetings} onAddMeeting={sfc.handleAddPpsrMeeting} drafts={sfc.ppsrDrafts}
              submittedReports={sfc.ppsrMySubmitted} onRefreshSubmitted={sfc.fetchPpsrMySubmitted}
              onSaveDraft={sfc.handleSavePpsrDraft} onUpdateDraft={sfc.handleUpdatePpsrDraft} onDeleteDraft={sfc.handleDeletePpsrDraft}
            />
          )}
          {activeModule === 'cft-awards' && (
            <CftAwardsModule
              kaizens={sfc.kaizens} ppsrReports={sfc.ppsrReports} userRole={kaizenRole}
              onUpdateKaizen={sfc.handleUpdateKaizen} onUpdatePpsrReport={sfc.handleUpdatePpsrReport}
              onNavigateHome={() => navigate('/sfc/global-dashboard')} onNavigateKaizen={() => navigate('/sfc/kaizen/dashboard')}
            />
          )}
        </Suspense>

        {sfc.inspectKaizen && <KaizenInspectModal kaizen={sfc.inspectKaizen} onClose={() => sfc.setInspectKaizen(null)} />}
        {sfc.inspectPpsr && <PpsrSheetInspect report={sfc.inspectPpsr} onClose={() => sfc.setInspectPpsr(null)} />}
        {sfc.toast && (
          <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-md border border-line border-l-4 border-l-brand bg-surface px-3.5 py-2.5 text-sm text-ink shadow-overlay flex items-start gap-3">
            <p className="flex-1 text-xs font-medium text-ink leading-relaxed">{sfc.toast.message}</p>
            <button type="button" onClick={() => sfc.setToast(null)} className="text-ink-muted hover:text-ink cursor-pointer">×</button>
          </div>
        )}
        <AccessDeniedModal isOpen={Boolean(deniedModal)} moduleName={deniedModal?.moduleName || ''} onClose={() => setDeniedModal(null)} />
      </AppShell>
    </ModuleGuard>
  );
}

export default function App() {
  return (
    <SfcProvider>
      <SfcWorkspace />
    </SfcProvider>
  );
}
