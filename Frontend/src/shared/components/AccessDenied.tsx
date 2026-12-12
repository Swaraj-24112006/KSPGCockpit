import { LayoutDashboard, Lightbulb, ShieldAlert } from 'lucide-react';
import { type RoleCategory, getRoleBadge } from '../../lib/rbac';
import { Badge, Banner, Button, Card } from '../../ui';

interface AccessDeniedProps {
  userRole?: RoleCategory;
  attemptedSection: string;
  onNavigateHome: () => void;
  onNavigateKaizen: () => void;
}

export default function AccessDenied({
  userRole = 'initiator',
  attemptedSection,
  onNavigateHome,
  onNavigateKaizen,
}: AccessDeniedProps) {
  const badge = getRoleBadge(userRole);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6 bg-canvas text-ink">
      <Card className="max-w-md w-full p-6 text-center space-y-5" stripe="danger">
        <div className="w-12 h-12 rounded-lg bg-danger-tint text-danger-ink flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ink">Access restricted</h2>
          <p className="text-xs text-ink-muted">Security policy · RBAC enforcement</p>
        </div>

        <Card className="bg-sunken/50 text-left space-y-1.5">
          <div className="text-xs font-medium text-ink-muted">Your active role</div>
          <div className="flex items-center gap-2">
            <Badge tone="info">{badge.label}</Badge>
          </div>
          <p className="text-xs text-ink-muted leading-snug">{badge.description}</p>
        </Card>

        <Banner tone="danger">
          The <span className="font-semibold">{attemptedSection}</span> section is not authorized for your role assignment.
        </Banner>

        <div className="space-y-2 pt-1">
          <Button
            variant="primary"
            icon={Lightbulb}
            onClick={onNavigateKaizen}
            className="w-full"
          >
            Return to Kaizen overview
          </Button>
          <Button
            variant="secondary"
            icon={LayoutDashboard}
            onClick={onNavigateHome}
            className="w-full"
          >
            Go to SFMS global dashboard
          </Button>
        </div>
      </Card>
    </div>
  );
}
