import { Compass, ShieldAlert } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
import { getRoleBadge, getUserModuleRole } from '../../lib/rbac';
import { Badge, Button } from '../../ui';
import FordTraceabilityModule from './FordTraceabilityModule';

export interface FordModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

const FORD_API_URL =
  import.meta.env.VITE_TRACEABILITY_API_URL ||
  (typeof window !== 'undefined' && window.location?.hostname
    ? `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${window.location.hostname}:8005/api/v1`
    : 'http://localhost:8005/api/v1');

export default function FordModule({
  currentUser,
  onBackToLanding,
  onLogout,
  onNavigateToSuperadmin,
}: FordModuleProps) {
  const isSuperadmin = Boolean(currentUser?.is_superadmin || currentUser?.role_category === 'superadmin');
  const rawFordRole = getUserModuleRole(currentUser, 'ford');
  const effectiveFordRole = isSuperadmin
    ? 'superadmin'
    : rawFordRole === 'none'
    ? currentUser?.role_category || 'initiator'
    : rawFordRole;
  const roleLabel = getRoleBadge(effectiveFordRole, 'Ford').label;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header
        data-theme="control-room"
        className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-50 shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            icon={Compass}
            onClick={onBackToLanding}
          >
            Go to cockpit
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge tone="info">{roleLabel}</Badge>

          {onNavigateToSuperadmin && isSuperadmin && (
            <Button
              variant="secondary"
              size="sm"
              icon={ShieldAlert}
              onClick={onNavigateToSuperadmin}
            >
              SuperAdmin
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 flex flex-col min-h-0">
        <FordTraceabilityModule
          embedded={true}
          showSidebar={true}
          apiBaseUrl={FORD_API_URL}
          onLogout={onLogout}
          className="flex-1 rounded-none border-0"
        />
      </div>
    </div>
  );
}
