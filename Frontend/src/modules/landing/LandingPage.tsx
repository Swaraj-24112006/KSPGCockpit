import { useState } from 'react';
import { ArrowRight, BarChart3, Bell, Boxes, FileSpreadsheet, HelpCircle, LogOut, QrCode, ShieldCheck, type LucideIcon } from 'lucide-react';
import { logout as authLogout, type AuthUser } from '../../lib/auth';
import { getRoleBadge, hasModuleAccess, type RoleCategory } from '../../lib/rbac';
import { Badge, Banner, Button, Card, PageHeader, Stat } from '../../ui';
import { AccessDeniedDialog, HelpDialog, NotificationsDialog } from './LandingDialogs';
import LandingHeader from './LandingHeader';

interface LandingPageProps {
  currentUser?: AuthUser | null;
  onLaunchSFC: () => void;
  onLaunchDWM: () => void;
  onLaunchMPS: () => void;
  onLaunchFord?: () => void;
  onLaunchDailyMd?: () => void;
  onLogout?: () => void;
  onNavigateToSuperadmin?: () => void;
}

interface WorkspaceItem {
  key: string;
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
      buttonId: 'launch-daily-md-btn',
      name: 'Daily MD Report',
      description: 'Executive Production Summary II, CRM weekly rollover, RMPM monitoring, 4M escalations, and manpower attendance.',
      countLabel: '8 views',
      toolsSummary: 'Executive summary · 4M register · RMPM · CRM · Manpower',
      actionLabel: 'Open Daily MD Report',
      icon: FileSpreadsheet,
      permitted: dailyMdPermitted,
      onOpen: handleLaunchDailyMd,
    },
  ];

  const permittedCount = workspaces.filter((w) => w.permitted).length;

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
          <Stat label="Integrated plant tools" value={26} hint="Applications, workflows, stations, and MIS views" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workspaces.map((w) => {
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
