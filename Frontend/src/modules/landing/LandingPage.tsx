import { useState } from 'react';
import { ArrowRight, BarChart3, Bell, Boxes, FileSpreadsheet, HelpCircle, LogOut, QrCode, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import { logout as authLogout, type AuthUser } from '../../lib/auth';
import { getRoleBadge, hasModuleAccess, type RoleCategory } from '../../lib/rbac';
import { Badge, Banner, Button, Card, PageHeader, Stat, Tabs, type TabItem } from '../../ui';
import { AccessDeniedDialog, HelpDialog, NotificationsDialog } from './LandingDialogs';
import LandingHeader from './LandingHeader';

interface LandingPageProps {
  currentUser?: AuthUser | null;
  onLaunchSFC: () => void;
  onLaunchDWM: () => void;
  onLaunchMPS: () => void;
  onLaunchFord?: () => void;
  onLaunchDailyMd?: () => void;
  onLaunchNcm?: () => void;
  onLogout?: () => void;
  onNavigateToSuperadmin?: () => void;
}

type LandingTab = 'operations' | 'scm';

const LANDING_TAB_STORAGE_KEY = 'kspg_cockpit_landing_tab';

interface WorkspaceItem {
  key: string;
  category: LandingTab;
  buttonId: string;
  name: string;
  description: string;
  countLabel: string;
  toolsSummary: string;
  actionLabel: string;
  icon: LucideIcon;
  permitted: boolean;
  onOpen: () => void;
}

export default function LandingPage({
  currentUser,
  onLaunchSFC,
  onLaunchDWM,
  onLaunchMPS,
  onLaunchFord,
  onLaunchDailyMd,
  onLaunchNcm,
  onLogout,
  onNavigateToSuperadmin,
}: LandingPageProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [deniedModule, setDeniedModule] = useState<string | null>(null);

  const userRole: RoleCategory = currentUser?.role_category || 'initiator';
  const roleBadge = getRoleBadge(userRole);
  const isSuperadmin = Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');

  const sfcPermitted =
    isSuperadmin ||
    !currentUser ||
    hasModuleAccess(currentUser, 'kaizen') ||
    hasModuleAccess(currentUser, 'ppsr') ||
    hasModuleAccess(currentUser, 'fives') ||
    hasModuleAccess(currentUser, 'redflag') ||
    hasModuleAccess(currentUser, 'safety');

  const dwmPermitted = isSuperadmin || !currentUser || hasModuleAccess(currentUser, 'checklist');
  const mpsPermitted = isSuperadmin || !currentUser || hasModuleAccess(currentUser, 'mps');
  const fordPermitted = true;
  const dailyMdPermitted = isSuperadmin || !currentUser || hasModuleAccess(currentUser, 'daily_md');
  const ncmPermitted = isSuperadmin || !currentUser || hasModuleAccess(currentUser, 'ncm');

  const [activeTab, setActiveTab] = useState<LandingTab>(() => {
    try {
      const saved = sessionStorage.getItem(LANDING_TAB_STORAGE_KEY);
      if (saved === 'operations' || saved === 'scm') return saved;
    } catch {
      /* ignore storage errors */
    }
    const onlyScmFloorPermitted =
      !sfcPermitted && !dwmPermitted && !ncmPermitted && (mpsPermitted || dailyMdPermitted);
    return onlyScmFloorPermitted ? 'scm' : 'operations';
  });

  const handleTabChange = (nextTab: string) => {
    const resolved: LandingTab = nextTab === 'scm' ? 'scm' : 'operations';
    setActiveTab(resolved);
    try {
      sessionStorage.setItem(LANDING_TAB_STORAGE_KEY, resolved);
    } catch {
      /* ignore storage errors */
    }
  };

  const handleLaunchSFC = () => {
    if (!sfcPermitted) {
      setDeniedModule('Shop Floor Control (SFC)');
      return;
    }
    onLaunchSFC();
  };

  const handleLaunchDWM = () => {
    if (!dwmPermitted) {
      setDeniedModule('Daily Work Management (DWM) — Checklist');
      return;
    }
    onLaunchDWM();
  };

  const handleLaunchMPS = () => {
    if (!hasModuleAccess(currentUser, 'mps')) {
      setDeniedModule('MPS Supply Chain & Inventory');
      return;
    }
    onLaunchMPS();
  };

  const handleLaunchDailyMd = () => {
    if (!dailyMdPermitted) {
      setDeniedModule('Daily MD Report & Executive MIS');
      return;
    }
    onLaunchDailyMd?.();
  };

  const handleLaunchNcm = () => {
    if (!ncmPermitted) {
      setDeniedModule('NCM Quarantine & Quality Control');
      return;
    }
    onLaunchNcm?.();
  };

  const handleLogout = async () => {
    await authLogout();
    onLogout?.();
  };

  const showModuleNotice = (modName: string) => {
    setToastMessage(`${modName} is staged for deployment in an upcoming release.`);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const workspaces: WorkspaceItem[] = [
    {
      key: 'sfc',
      category: 'operations',
      buttonId: 'launch-sfc-btn',
      name: 'Shop Floor Control',
      description: 'Kaizen improvements, PPSR 8D root-cause sheets, 5S audits, red flags, and safety incidents.',
      countLabel: '5 applications',
      toolsSummary: 'Kaizen · PPSR 8D · 5S · Red flag · Safety',
      actionLabel: 'Open SFC workspace',
      icon: BarChart3,
      permitted: sfcPermitted,
      onOpen: handleLaunchSFC,
    },
    {
      key: 'dwm',
      category: 'operations',
      buttonId: 'launch-dwm-btn',
      name: 'Daily Work Management',
      description: 'Operator machine checklists, first and last piece inspections, and shift production boards.',
      countLabel: '5 applications',
      toolsSummary: 'Machine checks · Pokayoke · Deviations · Shift logs',
      actionLabel: 'Open DWM workspace',
      icon: ShieldCheck,
      permitted: dwmPermitted,
      onOpen: handleLaunchDWM,
    },
    {
      key: 'mps',
      category: 'scm',
      buttonId: 'launch-mps-btn',
      name: 'MPS Supply Chain',
      description: 'Weekly MRP planning, BOM schedules, vendor deliveries, stock reports, and loss analytics.',
      countLabel: '4 workflows',
      toolsSummary: 'BOM & MRP · Vendor schedules · Stock · Loss review',
      actionLabel: 'Open MPS workspace',
      icon: Boxes,
      permitted: mpsPermitted,
      onOpen: handleLaunchMPS,
    },
    {
      key: 'ford',
      category: 'operations',
      buttonId: 'launch-ford-btn',
      name: 'Ford FG Traceability',
      description: 'Finished-goods packaging, Mother QR labels, factory dispatch, sister-plant marriage, and QA recalls.',
      countLabel: '4 stations',
      toolsSummary: 'Mother QR pack · Dispatch · Sister plant · QA recall',
      actionLabel: 'Open Ford traceability',
      icon: QrCode,
      permitted: fordPermitted,
      onOpen: () => onLaunchFord?.(),
    },
    {
      key: 'daily-md',
      category: 'scm',
      buttonId: 'launch-daily-md-btn',
      name: 'Daily MD Report',
      description: 'Executive production summary, 17-view suite with Control Tower, Biometric Manpower, Inventory Control Tower, Manpower Calc & OT ARF, Morning Plan, Shift Plan vs Actual, Data Hub, To Do List, Team Leader shift logs, 4M, RMPM, and CRM rollover.',
      countLabel: '17 views',
      toolsSummary: 'Control Tower · Biometric Manpower · Inventory Tower · Manpower Calc · To Do List · Daily/Shift reports · Data Hub · 4M · RMPM · CRM',
      actionLabel: 'Open Daily MD report',
      icon: FileSpreadsheet,
      permitted: dailyMdPermitted,
      onOpen: handleLaunchDailyMd,
    },
    {
      key: 'ncm',
      category: 'operations',
      buttonId: 'launch-ncm-btn',
      name: 'NCM Quarantine Control',
      description: 'Inward quarantine QR tagging, SLA ageing dwell cockpit, CFT disposition collaboration, cryptographic QA sign-off, and exit gate interlock.',
      countLabel: '7 stations',
      toolsSummary: 'Ageing SLA · Master data · Inward QR · CFT · QA sign-off · Exit gate · Audit',
      actionLabel: 'Open NCM workspace',
      icon: ShieldAlert,
      permitted: ncmPermitted,
      onOpen: handleLaunchNcm,
    },
  ];

  const permittedCount = workspaces.filter((w) => w.permitted).length;
  const operationsWorkspaces = workspaces.filter((w) => w.category === 'operations');
  const scmWorkspaces = workspaces.filter((w) => w.category === 'scm');
  const visibleWorkspaces = activeTab === 'scm' ? scmWorkspaces : operationsWorkspaces;

  const landingTabs: TabItem[] = [
    { id: 'operations', label: 'Plant operations', count: operationsWorkspaces.length },
    { id: 'scm', label: 'SCM', count: scmWorkspaces.length },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <LandingHeader
        roleLabel={roleBadge.label}
        isSuperadmin={isSuperadmin}
        onNavigateToSuperadmin={onNavigateToSuperadmin}
      />

      <main className="flex-1 w-full max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <PageHeader
          title="KSPG Cockpit"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" icon={Bell} onClick={() => setShowNotifications(true)}>
                Notifications
              </Button>
              <Button variant="secondary" size="sm" icon={HelpCircle} onClick={() => setShowHelp(true)}>
                Help
              </Button>
              <Button variant="ghost" size="sm" icon={LogOut} onClick={handleLogout}>
                Sign out
              </Button>
            </div>
          }
        />

        {toastMessage && (
          <Banner
            tone="info"
            action={
              <Button variant="ghost" size="sm" onClick={() => setToastMessage(null)}>
                Dismiss
              </Button>
            }
          >
            {toastMessage}
          </Banner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat label="Operations workspaces" value={workspaces.length} hint="Plant suites available in Cockpit" />
          <Stat
            label="Permitted for your role"
            value={`${permittedCount} of ${workspaces.length}`}
            tone={permittedCount === workspaces.length ? 'ok' : 'neutral'}
            hint={roleBadge.label}
          />
          <Stat label="Integrated plant tools" value={32} hint="Applications, workflows, and stations" />
        </div>

        <section className="space-y-4">
          <Tabs
            tabs={landingTabs}
            value={activeTab}
            onChange={handleTabChange}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleWorkspaces.map((w) => {
              const Icon = w.icon;
              return (
                <Card key={w.key} className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-5 h-5 text-ink-muted shrink-0" strokeWidth={1.75} />
                        <h2 className="text-base font-semibold text-ink truncate">{w.name}</h2>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone="neutral">{w.countLabel}</Badge>
                        <Badge tone={w.permitted ? 'ok' : 'neutral'} dot={w.permitted}>
                          {w.permitted ? 'Permitted' : 'Restricted'}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-ink-muted max-w-prose">{w.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
                    <span className="text-xs text-ink-muted">{w.toolsSummary}</span>
                    <Button id={w.buttonId} variant="secondary" size="sm" icon={ArrowRight} onClick={w.onOpen}>
                      {w.actionLabel}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface px-4 sm:px-6 py-3 text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
        <span>KSPG internal plant operations</span>
        <span>Release 01.44</span>
      </footer>

      <NotificationsDialog
        open={showNotifications}
        onClose={() => setShowNotifications(false)}
        currentUser={currentUser}
        roleLabel={roleBadge.label}
      />

      <HelpDialog open={showHelp} onClose={() => setShowHelp(false)} />

      <AccessDeniedDialog moduleName={deniedModule} onClose={() => setDeniedModule(null)} />
    </div>
  );
}
