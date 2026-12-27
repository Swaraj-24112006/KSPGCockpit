import { useState } from 'react';
import { ArrowRight, Bell, HelpCircle, Trophy } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { getRoleBadge, hasModuleAccess, type RoleCategory } from '../../lib/rbac';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { Badge, Button, Card, PageHeader, Stat, Tabs } from '../../ui';
import type { FiveSAudit, Kaizen, PpsrReport, RedFlag, SafetyIncident } from '../../types';
import { formatIndianRupeesCompact } from '../../utils';
import { buildSfcApps } from './sfcApps';
import { SfcDashboardModals } from './SfcDashboardModals';

export interface SfcDashboardProps {
  currentUser?: AuthUser | null;
  kaizens: Kaizen[];
  redFlags: RedFlag[];
  fiveSAudits: FiveSAudit[];
  safetyIncidents: SafetyIncident[];
  ppsrReports: PpsrReport[];
  onNavigateToModule: (
    module: 'kaizen' | 'redflag' | 'fives' | 'safety' | 'ppsr' | 'cft-awards',
    subAction?: string
  ) => void;
  onBackToLanding?: () => void;
  onLogout?: () => void;
  onNavigateToSuperadmin?: () => void;
}

type SfcFilterId = 'all' | 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety';

export default function SfcDashboard({
  currentUser,
  kaizens,
  redFlags,
  fiveSAudits,
  safetyIncidents,
  ppsrReports,
  onNavigateToModule,
}: SfcDashboardProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [activeFilter, setActiveFilter] = useState<SfcFilterId>('all');
  const [deniedModal, setDeniedModal] = useState<{ moduleName: string } | null>(null);

  const handleLaunchApp = (
    appId: 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety' | 'cft-awards',
    appName: string
  ) => {
    if (!hasModuleAccess(currentUser, appId)) {
      setDeniedModal({ moduleName: appName });
      return;
    }
    onNavigateToModule(appId);
  };

  const userRole: RoleCategory = currentUser?.role_category || 'initiator';
  const roleBadge = getRoleBadge(userRole);
  const hasFiveSAccess = hasModuleAccess(currentUser, 'fives');

  const approvedKaizens = kaizens.filter((k) => k.status === 'Approved' || k.status === 'Good Point').length;
  const pendingKaizens = kaizens.filter((k) => k.status === 'Pending').length;
  const totalKaizenSavings = kaizens.reduce((sum, k) => sum + (k.costSave || 0), 0);

  const openRedFlags = redFlags.filter((r) => r.status === 'Open' || r.status === 'In-Progress');
  const closedRedFlagsCount = redFlags.filter((r) => r.status === 'Closed').length;

  const avgFiveSScore =
    fiveSAudits.length > 0
      ? Math.round(fiveSAudits.reduce((sum, a) => sum + a.totalScore, 0) / fiveSAudits.length)
      : 0;

  const openSafetyCount = safetyIncidents.filter((s) => s.status === 'Open').length;
  const activePpsrCount = ppsrReports.filter((p) => p.status !== 'Closed').length;

  const sfcApps = buildSfcApps({
    totalKaizenSavings,
    approvedKaizens,
    pendingKaizens,
    kaizensCount: kaizens.length,
    activePpsrCount,
    avgFiveSScore,
    fiveSAuditsCount: fiveSAudits.length,
    redFlagsCount: redFlags.length,
    openRedFlagsCount: openRedFlags.length,
    closedRedFlagsCount,
    openSafetyCount,
  }).filter((app) => app.id !== 'fives' || hasFiveSAccess);

  const filteredApps = activeFilter === 'all' ? sfcApps : sfcApps.filter((app) => app.id === activeFilter);

  const filterTabs = [
    { id: 'all', label: 'All apps', count: sfcApps.length },
    { id: 'kaizen', label: 'Kaizen' },
    { id: 'ppsr', label: 'PPSR 8D' },
    ...(hasFiveSAccess ? [{ id: 'fives', label: '5S audits' }] : []),
    { id: 'redflag', label: 'Red flag', count: openRedFlags.length > 0 ? openRedFlags.length : undefined },
    { id: 'safety', label: 'Safety', count: openSafetyCount > 0 ? openSafetyCount : undefined },
  ];

  return (
    <div className="max-w-[1536px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <PageHeader
        title="Shop Floor Control"
        description={
          hasFiveSAccess
            ? 'Launch continuous improvement, 8D problem solving, 5S auditing, red flag alerts, and safety modules.'
            : 'Launch continuous improvement, 8D problem solving, red flag alerts, and safety modules.'
        }
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" icon={Bell} onClick={() => setShowNotifications(true)}>
              Status
            </Button>
            <Button variant="ghost" size="sm" icon={HelpCircle} onClick={() => setShowHelp(true)}>
              Guide
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat
          label="Verified Kaizen savings"
          value={formatIndianRupeesCompact(totalKaizenSavings)}
          tone="ok"
          hint={`${approvedKaizens} approved sheets`}
        />
        <Stat
          label="Active PPSR (8D)"
          value={activePpsrCount}
          hint={`${ppsrReports.length} total problem reports`}
        />
        <Stat
          label="Open red flags"
          value={openRedFlags.length}
          tone={openRedFlags.length > 0 ? 'danger' : 'ok'}
          hint={`${closedRedFlagsCount} resolved`}
        />
        {hasFiveSAccess ? (
          <Stat
            label="Average 5S score"
            value={`${avgFiveSScore}%`}
            tone={avgFiveSScore >= 80 ? 'ok' : fiveSAudits.length > 0 ? 'warn' : 'neutral'}
            hint={`${openSafetyCount} open safety hazards`}
          />
        ) : (
          <Stat
            label="Open safety hazards"
            value={openSafetyCount}
            tone={openSafetyCount > 0 ? 'danger' : 'ok'}
            hint="Zero harm safety desk"
          />
        )}
      </div>

      <Tabs
        tabs={filterTabs}
        value={activeFilter}
        onChange={(id) => setActiveFilter(id as SfcFilterId)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredApps.map((app) => {
          const AppIcon = app.icon;
          return (
            <Card key={app.id} stripe={app.stripe} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AppIcon className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-ink">{app.name}</h2>
                      <p className="text-xs text-ink-muted">{app.categoryLabel}</p>
                    </div>
                  </div>
                  <Badge tone={app.statusTone} dot>
                    {app.statusLabel}
                  </Badge>
                </div>

                <p className="text-sm text-ink-muted max-w-prose">{app.description}</p>

                <dl className="grid grid-cols-3 gap-2 pt-2 border-t border-line">
                  {app.metrics.map((metric) => (
                    <div key={metric.label} className="min-w-0">
                      <dt className="text-xs text-ink-muted truncate">{metric.label}</dt>
                      <dd className="text-xs font-semibold text-ink tabular-nums truncate mt-0.5">
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="pt-3 border-t border-line flex justify-end">
                <Button
                  id={`launch-${app.id}-btn`}
                  variant="secondary"
                  size="sm"
                  icon={ArrowRight}
                  onClick={() => handleLaunchApp(app.id, app.name)}
                >
                  {app.launchLabel}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card stripe="warn" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Trophy className="w-5 h-5 text-warn shrink-0 mt-0.5" strokeWidth={1.75} />
          <div>
            <h3 className="text-base font-semibold text-ink">CFT monthly excellence awards</h3>
            <p className="text-sm text-ink-muted">
              Evaluate monthly nominations, committee scoring, and best Kaizen and PPSR winners.
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => handleLaunchApp('cft-awards', 'Monthly CFT Excellence Awards')}
        >
          Open CFT awards
        </Button>
      </Card>

      <SfcDashboardModals
        toastMessage={toastMessage}
        onDismissToast={() => setToastMessage(null)}
        showNotifications={showNotifications}
        onCloseNotifications={() => setShowNotifications(false)}
        showHelp={showHelp}
        onCloseHelp={() => setShowHelp(false)}
        approvedKaizens={approvedKaizens}
        activePpsrCount={activePpsrCount}
        openRedFlagsCount={openRedFlags.length}
        openSafetyCount={openSafetyCount}
        currentUser={currentUser}
        roleLabel={roleBadge.label}
      />

      <AccessDeniedModal
        isOpen={Boolean(deniedModal)}
        moduleName={deniedModal?.moduleName || ''}
        onClose={() => setDeniedModal(null)}
      />
    </div>
  );
}
