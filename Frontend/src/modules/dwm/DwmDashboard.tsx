import { useState } from 'react';
import { Bell, HelpCircle, LogOut } from 'lucide-react';
import { logout as authLogout, type AuthUser } from '../../lib/auth';
import { getRoleBadge, hasModuleAccess, type RoleCategory } from '../../lib/rbac';
import { Badge, Banner, Button, Card, PageHeader, Stat, Tabs } from '../../ui';
import { DWM_APPS, type DwmAppDef, type DwmFilter } from './dwmApps';
import {
  DwmDeniedDialog,
  DwmHelpDialog,
  DwmNotificationsDialog,
  StagedAppDialog,
} from './DwmDialogs';
import DwmHeader from './DwmHeader';

export interface DwmDashboardProps {
  currentUser?: AuthUser | null;
  onBackToLanding: () => void;
  onLaunchChecklist: () => void;
  onLogout?: () => void;
  onNavigateToSuperadmin?: () => void;
}

export default function DwmDashboard({
  currentUser,
  onBackToLanding,
  onLaunchChecklist,
  onLogout,
  onNavigateToSuperadmin,
}: DwmDashboardProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [selectedAppModal, setSelectedAppModal] = useState<DwmAppDef | null>(null);
  const [activeFilter, setActiveFilter] = useState<DwmFilter>('all');
  const [deniedModule, setDeniedModule] = useState<string | null>(null);

  const userRole: RoleCategory = currentUser?.role_category || 'initiator';
  const roleBadge = getRoleBadge(userRole);
  const isSuperadmin = Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');

  const handleLogout = async () => {
    await authLogout();
    onLogout?.();
  };

  const showModuleNotice = (modName: string) => {
    setToastMessage(`${modName} is staged for deployment in an upcoming DWM release.`);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const filteredApps = activeFilter === 'all' ? DWM_APPS : DWM_APPS.filter((a) => a.category === activeFilter);
  const activeCount = DWM_APPS.filter((a) => a.active).length;

  const filterTabs = [
    { id: 'all', label: 'All workflows', count: DWM_APPS.length },
    { id: 'execution', label: 'Checklist', count: DWM_APPS.filter((a) => a.category === 'execution').length },
    { id: 'quality', label: 'Inspections', count: DWM_APPS.filter((a) => a.category === 'quality').length },
    { id: 'production', label: 'Production', count: DWM_APPS.filter((a) => a.category === 'production').length },
  ];

  const handleAppLaunch = (app: DwmAppDef) => {
    if (app.active || app.id === 'checklist') {
      if (!hasModuleAccess(currentUser, 'checklist')) {
        setDeniedModule('Checklist Verification');
        return;
      }
      onLaunchChecklist();
    } else {
      setSelectedAppModal(app);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <DwmHeader
        roleLabel={roleBadge.label}
        isSuperadmin={isSuperadmin}
        onBackToLanding={onBackToLanding}
        onNavigateToSuperadmin={onNavigateToSuperadmin}
      />

      <main className="flex-1 w-full max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <PageHeader
          title="Daily Work Management"
          description="Operator machine checklists, first and last piece inspections, and shift production boards."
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
          <Stat label="DWM workflows" value={DWM_APPS.length} hint="Configured plant operations" />
          <Stat label="Live on floor" value={activeCount} tone="ok" hint="Checklist verification ready" />
          <Stat label="Staged for rollout" value={DWM_APPS.length - activeCount} hint="Inspections and production" />
        </div>

        <Tabs
          tabs={filterTabs}
          value={activeFilter}
          onChange={(v) => setActiveFilter(v as DwmFilter)}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredApps.map((app) => {
            const AppIcon = app.icon;
            return (
              <Card
                key={app.id}
                stripe={app.active ? 'ok' : undefined}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AppIcon className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-ink">{app.name}</h2>
                        <p className="text-xs text-ink-muted">{app.categoryLabel}</p>
                      </div>
                    </div>
                    <Badge tone={app.active ? 'ok' : 'neutral'} dot={app.active}>
                      {app.active ? 'Live' : 'Staged'}
                    </Badge>
                  </div>

                  <p className="text-sm text-ink-muted max-w-prose">{app.description}</p>
                </div>

                <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">
                    {app.capabilities.slice(0, 2).join(' · ')}
                  </span>
                  <Button
                    id={`launch-${app.id}-btn`}
                    variant={app.active ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleAppLaunch(app)}
                  >
                    {app.active ? 'Open checklist' : 'View details'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-line bg-surface px-4 sm:px-6 py-3 text-xs text-ink-muted flex flex-wrap items-center justify-between gap-2">
        <span>KSPG Daily Work Management · 5 workflows</span>
        <Button variant="ghost" size="sm" onClick={onBackToLanding}>
          Return to Cockpit
        </Button>
      </footer>

      <StagedAppDialog
        app={selectedAppModal}
        onRequestAccess={showModuleNotice}
        onClose={() => setSelectedAppModal(null)}
      />
      <DwmNotificationsDialog
        open={showNotifications}
        onClose={() => setShowNotifications(false)}
        currentUser={currentUser}
        roleLabel={roleBadge.label}
      />
      <DwmHelpDialog open={showHelp} onClose={() => setShowHelp(false)} />
      <DwmDeniedDialog moduleName={deniedModule} onClose={() => setDeniedModule(null)} />
    </div>
  );
}
