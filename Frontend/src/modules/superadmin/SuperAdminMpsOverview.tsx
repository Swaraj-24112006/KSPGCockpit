import { ExternalLink, Package } from 'lucide-react';
import { MPS_ROLE_DEFINITIONS } from '../../lib/rbac';
import { Badge, Banner, Button, Card } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';

interface SuperAdminMpsOverviewProps {
  modRolesSummary: Record<string, Record<string, number>>;
  onNavigateToMps?: () => void;
}

export function SuperAdminMpsOverview({
  modRolesSummary,
  onNavigateToMps,
}: SuperAdminMpsOverviewProps) {
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-warn-tint text-warn-ink flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Master Production Schedule (MPS) & inventory role governance
              </h2>
              <p className="text-xs text-ink-muted">
                Manage demand, supply, production, and management roles across the MPS module.
              </p>
            </div>
          </div>

          {onNavigateToMps && (
            <Button variant="secondary" size="sm" icon={ExternalLink} onClick={onNavigateToMps}>
              Launch MPS workspace
            </Button>
          )}
        </div>

        <Banner tone="ok" title="Open operational access active">
          All four MPS roles currently grant complete access across MPS planning grids, weekly execution, vendor-buyer allocations, stock buffers, and plan freeze controls. SuperAdmins retain global root access.
        </Banner>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {MPS_ROLE_DEFINITIONS.map((def) => {
          const assignedCount = modRolesSummary?.mps?.[def.id] ?? 0;
          const tone = getRoleBadgeTone('mps', def.id);
          return (
            <Card key={def.id} stripe={tone === 'info' ? 'brand' : tone === 'warn' ? 'warn' : tone === 'ok' ? 'ok' : 'danger'} className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{def.label}</span>
                  <Badge tone={tone}>{assignedCount} Assigned</Badge>
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">{def.description}</p>
              </div>
              <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                <span>Role key</span>
                <code className="font-code px-1.5 py-0.5 rounded-sm bg-sunken text-ink">{def.id}</code>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
