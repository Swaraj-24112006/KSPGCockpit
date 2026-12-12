import { BarChart3, ExternalLink } from 'lucide-react';
import { DAILY_MD_ROLE_DEFINITIONS } from '../../lib/rbac';
import { Badge, Banner, Button, Card } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';

interface DailyMdSummaryCardsProps {
  dmSummary: Record<string, number>;
  superCount: number;
  unassignedCount: number;
  onLaunchDailyMd?: () => void;
}

export function DailyMdSummaryCards({
  dmSummary,
  superCount,
  unassignedCount,
  onLaunchDailyMd,
}: DailyMdSummaryCardsProps) {
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-ok-tint text-ok-ink flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Daily MD report &amp; executive MIS — role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Configure role-based access and mini-factory isolation across Daily MD reporting.
              </p>
            </div>
          </div>

          {onLaunchDailyMd && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onLaunchDailyMd}>
              Launch Daily MD report
            </Button>
          )}
        </div>

        <Banner tone="ok" title="Strict four-role access & mini-factory isolation enforced">
          <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
            <li>
              <strong>Dashboard viewer (Operator):</strong> Read-only access to dashboards, reports, metrics, and filters.
            </li>
            <li>
              <strong>Mini-factory manager (MF Manager):</strong> Isolated to their assigned mini-factory (for example MF1 only, MF2 only).
            </li>
            <li>
              <strong>Demand planner:</strong> Upload, update, and replace production plans and run CRM rollover.
            </li>
            <li>
              <strong>Coordinator:</strong> Full administrative access across all mini-factories, plans, settings, and role governance.
            </li>
          </ul>
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {DAILY_MD_ROLE_DEFINITIONS.map((def) => {
          const count = dmSummary[def.id] ?? 0;
          const tone = getRoleBadgeTone('daily_md', def.id);
          return (
            <Card key={def.id} stripe={tone === 'info' ? 'brand' : tone === 'ok' ? 'ok' : tone === 'warn' ? 'warn' : undefined} className="flex flex-col justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{def.label}</span>
                  <Badge tone={tone}>{def.shortLabel}</Badge>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">{def.description}</p>
              </div>
              <div className="text-xs text-ink-muted tabular-nums">
                <span className="text-xl font-semibold text-ink mr-1">{count}</span> active assignments
              </div>
            </Card>
          );
        })}

        <Card stripe="danger" className="flex flex-col justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">SuperAdmin / Unassigned</span>
              <Badge tone="danger">Root / None</Badge>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              {superCount} global root admin(s) · {unassignedCount} user(s) without Daily MD role.
            </p>
          </div>
          <div className="text-xs text-ink-muted tabular-nums">
            <span className="text-xl font-semibold text-ink mr-1">{unassignedCount}</span> unassigned users
          </div>
        </Card>
      </div>
    </div>
  );
}
