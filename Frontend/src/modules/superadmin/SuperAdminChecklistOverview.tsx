import { ClipboardCheck, ExternalLink, RefreshCw } from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../ui';
import type { SummaryData } from './types';

interface SuperAdminChecklistOverviewProps {
  summary: SummaryData | null;
  modRolesSummary: Record<string, Record<string, number>>;
  checklistUsersError: string | null;
  fetchChecklistUsers: () => void;
  onNavigateToChecklist?: () => void;
}

export function SuperAdminChecklistOverview({
  summary,
  modRolesSummary,
  checklistUsersError,
  fetchChecklistUsers,
  onNavigateToChecklist,
}: SuperAdminChecklistOverviewProps) {
  const coordCount = modRolesSummary?.checklist?.coordinator ?? 0;
  const opCount = modRolesSummary?.checklist?.operator ?? 0;
  const superCount = summary?.kpi?.superadmin_count ?? (summary?.kpi as any)?.superadminCount ?? 1;
  const totalU = summary?.kpi?.total_users ?? (summary?.kpi as any)?.totalUsers ?? 0;
  const unassignedCount = Math.max(0, totalU - (coordCount + opCount));

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Daily Work Management (DWM) — Checklist role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Enforce coordinator and station operator access for daily verification checklists.
              </p>
            </div>
          </div>

          {onNavigateToChecklist && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onNavigateToChecklist}>
              Launch checklist workspace
            </Button>
          )}
        </div>

        <Banner tone="info" title="Strict role-based access control enforced">
          <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
            <li>
              <strong>Coordinator:</strong> Unrestricted access across Master Portal, Plant Dashboard, Fill Checklist, and Coordinator Admin.
            </li>
            <li>
              <strong>Operator:</strong> Restricted strictly to the Fill Checklist verification screen; admin and plant dashboards are hidden.
            </li>
            <li>
              <strong>SuperAdmin root:</strong> Retains global master oversight across all mini-factories, stations, and administrative controls.
            </li>
          </ul>
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card stripe="brand" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Checklist coordinator</span>
            <Badge tone="info">Full access</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Access to all tabs: Master Portal, Plant Dashboard, Fill Checklist, and Coordinator Admin.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-brand-ink mr-1">{coordCount}</span> active assignments
          </div>
        </Card>

        <Card stripe="ok" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Checklist operator</span>
            <Badge tone="ok">Fill only</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Restricted strictly to the station verification checklist; admin and dashboard are hidden.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ok-ink mr-1">{opCount}</span> active assignments
          </div>
        </Card>

        <Card stripe="danger" className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">SuperAdmin master</span>
            <Badge tone="danger">Platform root</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Global root access across all modules, mini-factories, checklist views, and governance tools.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-danger-ink mr-1">{superCount}</span> administrators
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Unassigned users</span>
            <Badge tone="neutral">No access</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Users without an assigned checklist role cannot view or submit verification checklists.
          </p>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ink mr-1">{unassignedCount}</span> unassigned users
          </div>
        </Card>
      </div>

      {checklistUsersError && (
        <Banner
          tone="danger"
          title="Unable to load Checklist users"
          action={
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => fetchChecklistUsers()}>
              Retry
            </Button>
          }
        >
          {checklistUsersError}
        </Banner>
      )}
    </div>
  );
}
