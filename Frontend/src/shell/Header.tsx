import { BarChart3, Compass, ShieldAlert } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { getUser } from '../lib/auth';
import {
  getFiveSRoleBadge,
  getRedFlagRoleBadge,
  getRoleBadge,
  getSafetyDeskRoleBadge,
  getUserFiveSRole,
  getUserModuleRole,
  getUserRedFlagRole,
  getUserSafetyDeskRole,
} from '../lib/rbac';
import { Badge, Button } from '../ui';

const MODULE_ROLE_LABELS: Record<string, string> = {
  kaizen: 'Kaizen',
  ppsr: 'PPSR',
  fives: '5S',
  'cft-awards': 'CFT Awards',
};

function resolveCurrentTabRoleLabel(user: ReturnType<typeof getUser>, currentModule: string): string {
  const isAdmin = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
  if (isAdmin) return 'Super Administrator';

  if (currentModule === 'redflag') {
    return getRedFlagRoleBadge(getUserRedFlagRole(user)).label;
  }
  if (currentModule === 'safety') {
    return getSafetyDeskRoleBadge(getUserSafetyDeskRole(user)).label;
  }
  if (currentModule === 'fives') {
    return getFiveSRoleBadge(getUserFiveSRole(user)).label;
  }
  if (currentModule === 'global-dashboard') {
    return getRoleBadge(user?.role_category || 'initiator', 'SFC').label;
  }
  const roleCat = getUserModuleRole(user, currentModule);
  return getRoleBadge(roleCat, MODULE_ROLE_LABELS[currentModule]).label;
}

export default function Header() {
  const navigate = useNavigate();
  const { module: rawModule } = useParams<{ module?: string }>();
  const currentModule = rawModule || 'global-dashboard';
  const user = getUser();
  const isSuperadmin = Boolean(user?.is_superadmin || user?.role_category === 'superadmin');
  const roleLabel = resolveCurrentTabRoleLabel(user, currentModule);

  return (
    <header
      data-theme="control-room"
      className="h-12 bg-canvas text-ink border-b border-line px-4 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30 print:hidden"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Button variant="ghost" size="sm" icon={Compass} onClick={() => navigate('/')}>
          Go to cockpit
        </Button>
        {currentModule !== 'global-dashboard' && (
          <Button variant="ghost" size="sm" icon={BarChart3} onClick={() => navigate('/sfc/global-dashboard')}>
            SFC dashboard
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Badge tone="info">{roleLabel}</Badge>

        {isSuperadmin && (
          <Button variant="secondary" size="sm" icon={ShieldAlert} onClick={() => navigate('/admin')}>
            SuperAdmin
          </Button>
        )}
      </div>
    </header>
  );
}
