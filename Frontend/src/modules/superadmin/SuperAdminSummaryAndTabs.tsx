import { RefreshCw, X } from 'lucide-react';
import { Badge, Banner, Button, Card, PageHeader, Tabs } from '../../ui';
import type { SuperAdminTab } from './SuperAdminSidebar';
import type { SummaryData, UserRow } from './types';

interface SuperAdminSummaryAndTabsProps {
  activeTab: SuperAdminTab;
  setActiveTab: (tab: SuperAdminTab) => void;
  summary: SummaryData | null;
  loadingSummary: boolean;
  summaryError: string | null;
  users: UserRow[];
  totalUsersCount: number;
  tempPasswordSuccess: { username: string; tempPass: string } | null;
  setTempPasswordSuccess: (val: { username: string; tempPass: string } | null) => void;
  modRolesSummary: Record<string, Record<string, number>>;
  fetchSummary: () => void;
}

export function SuperAdminSummaryAndTabs({
  activeTab,
  setActiveTab,
  summary,
  loadingSummary,
  summaryError,
  totalUsersCount,
  tempPasswordSuccess,
  setTempPasswordSuccess,
  modRolesSummary,
  fetchSummary,
}: SuperAdminSummaryAndTabsProps) {
  const mpsPlanners =
    (modRolesSummary?.mps?.demand_planner ?? 0) +
    (modRolesSummary?.mps?.supply_planner ?? 0) +
    (modRolesSummary?.mps?.production ?? 0) +
    (modRolesSummary?.mps?.management ?? 0);
  const safetyCount =
    (modRolesSummary?.safety_desk?.coordinator ?? 0) +
    (modRolesSummary?.safety_desk?.committee ?? 0) +
    (modRolesSummary?.safety_desk?.initiator ?? 0) +
    (modRolesSummary?.safety_desk?.medical_officer ?? 0);
  const rfCount =
    (modRolesSummary?.redflag?.coordinator ?? 0) +
    (modRolesSummary?.redflag?.quality_reviewer ?? 0) +
    (modRolesSummary?.redflag?.action_owner ?? 0) +
    (modRolesSummary?.redflag?.initiator ?? 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="SuperAdmin governance"
        description="Manage platform user accounts, mini-factory authorization scopes, module roles, and audit activity."
      />

      {summaryError && (
        <Banner
          tone="danger"
          title="Summary metrics unavailable"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchSummary()}>
              Retry
            </Button>
          }
        >
          {summaryError}
        </Banner>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card className="flex flex-col justify-between gap-2">
          <div className="text-xs font-medium text-ink-muted">Total platform users</div>
          <div className="text-2xl font-semibold tabular-nums text-ink">
            {loadingSummary ? '...' : summary?.kpi?.total_users ?? 0}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Badge tone="ok" dot>{summary?.kpi?.active_users ?? 0} Active</Badge>
            <Badge tone="danger" dot>{summary?.kpi?.disabled_users ?? 0} Disabled</Badge>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-2">
          <div className="text-xs font-medium text-ink-muted">Mini-factory distribution</div>
          <div className="flex flex-wrap gap-1.5">
            {['MF1', 'MF2', 'MF3', 'Central'].map((mf) => (
              <Badge key={mf} tone="neutral">
                {mf}: {summary?.mini_factory_distribution?.[mf] ?? 0}
              </Badge>
            ))}
          </div>
          <div className="text-xs text-ink-muted">Users assigned to isolated factory scopes</div>
        </Card>

        <Card className="flex flex-col justify-between gap-2">
          <div className="text-xs font-medium text-ink-muted">Module role coverage</div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="ok">Kaizen active</Badge>
            <Badge tone="warn">MPS active</Badge>
            <Badge tone="neutral">PPSR</Badge>
            <Badge tone="neutral">Safety</Badge>
          </div>
          <div className="text-xs text-ink-muted tabular-nums">
            Kaizen: {modRolesSummary?.kaizen?.coordinator ?? 0} Coords · MPS: {mpsPlanners} · Safety: {safetyCount} · RF: {rfCount}
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-2">
          <div className="text-xs font-medium text-ink-muted">Security & session mesh</div>
          <div className="text-lg font-semibold tabular-nums text-ink">
            {summary?.security?.active_redis_sessions ?? 0} Redis sessions
          </div>
          <div className="text-xs text-ink-muted tabular-nums">
            {summary?.security?.recent_audit_events_24h ?? 0} audit entries in last 24h · Immediate session revocation
          </div>
        </Card>
      </div>

      {tempPasswordSuccess && (
        <Banner
          tone="ok"
          title={`Temporary password generated for ${tempPasswordSuccess.username}`}
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              aria-label="Dismiss temporary password notice"
              onClick={() => setTempPasswordSuccess(null)}
            />
          }
        >
          Temporary password:{' '}
          <code className="font-code px-1.5 py-0.5 rounded-sm bg-surface border border-line text-ink">
            {tempPasswordSuccess.tempPass}
          </code>{' '}
          (user must change this on first login).
        </Banner>
      )}

      <div className="lg:hidden">
        <Tabs
          value={activeTab}
          onChange={(id) => setActiveTab(id as SuperAdminTab)}
          tabs={[
            { id: 'users', label: 'Users', count: totalUsersCount },
            { id: 'mps', label: 'MPS roles' },
            { id: 'checklist', label: 'Checklist DWM' },
            { id: 'daily_md', label: 'Daily MD' },
            { id: 'roles', label: 'Role matrix' },
            { id: 'audit', label: 'Audit trail' },
          ]}
        />
      </div>
    </div>
  );
}
