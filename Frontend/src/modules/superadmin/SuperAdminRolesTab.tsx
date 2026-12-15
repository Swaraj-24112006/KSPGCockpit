import { Card, Badge } from '../../ui';

const ROLE_MODELS = [
  {
    title: 'SuperAdmin (Platform root)',
    tone: 'danger' as const,
    stripe: 'danger' as const,
    scope: 'Global (unrestricted across all mini-factories and modules)',
    description:
      'Platform-wide user management, role assignments, forced password changes, instant session revocation, and security audit inspection.',
  },
  {
    title: 'Module coordinator',
    tone: 'info' as const,
    stripe: 'brand' as const,
    scope: 'Restricted to assigned mini-factory (for example MF2 Coordinator manages only MF2 records)',
    description:
      'Approval, CFT assignment, verification gating, rework requests, and lifecycle transitions for their assigned module.',
  },
  {
    title: 'Committee member',
    tone: 'warn' as const,
    stripe: 'warn' as const,
    scope: 'Scoped to designated factory domain',
    description:
      'Reviewing suggestions, qualitative scoring, feasibility ratings, and action item completion.',
  },
  {
    title: 'Initiator / Operator',
    tone: 'neutral' as const,
    stripe: undefined,
    scope: 'Operator level in assigned plant',
    description:
      'Draft creation, photo upload, idea submission, and tracking progress of own submitted records.',
  },
];

export function SuperAdminRolesTab() {
  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-ink">
          Extensible module RBAC & mini-factory scoping model
        </h2>
        <p className="text-sm text-ink-muted mt-0.5">
          Reference access tiers enforced across platform modules and factory boundaries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLE_MODELS.map((item) => (
          <Card key={item.title} stripe={item.stripe} className="bg-sunken/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
              <Badge tone={item.tone}>RBAC tier</Badge>
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">{item.description}</p>
            <div className="text-xs font-medium text-brand-ink">Scope: {item.scope}</div>
          </Card>
        ))}
      </div>
    </Card>
  );
}
