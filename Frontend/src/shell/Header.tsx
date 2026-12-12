import { BarChart3, Compass, LogOut, Menu, ShieldAlert } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { getUser, logout as authLogout } from '../lib/auth';
import { getRoleBadge, getUserModuleRole } from '../lib/rbac';
import { cx } from '../lib/cx';
import type { UserPersona } from '../types';
import { Badge, Button } from '../ui';

const MODULE_TITLES: Record<string, string> = {
  'global-dashboard': 'SFC Dashboard',
  fives: '5S Auditing',
  safety: 'Safety Desk',
  redflag: 'Red Flags',
  ppsr: 'PPSR (8D)',
  kaizen: 'Kaizen Tracker',
  'cft-awards': 'CFT Monthly Awards',
};

const PERSONAS: { id: UserPersona; label: string }[] = [
  { id: 'operator', label: 'Operator' },
  { id: 'committee', label: 'Committee' },
  { id: 'manager', label: 'Manager' },
];

export default function Header({
  persona,
  onPersonaChange,
  onMenuClick,
}: {
  persona: UserPersona;
  onPersonaChange: (p: UserPersona) => void;
  onMenuClick: () => void;
}) {
  const navigate = useNavigate();
  const { module: rawModule } = useParams<{ module?: string }>();
  const currentModule = rawModule || 'global-dashboard';
  const moduleTitle = MODULE_TITLES[currentModule] || 'SFC Workspace';
  const user = getUser();
  const roleCat = getUserModuleRole(user, currentModule === 'global-dashboard' ? 'kaizen' : currentModule);
  const roleBadge = getRoleBadge(
    roleCat,
    currentModule === 'kaizen' ? 'Kaizen' : currentModule === 'ppsr' ? 'PPSR' : undefined
  );

  const handleLogout = async () => {
    await authLogout();
    navigate('/login', { replace: true });
  };

  return (
    <header
      data-theme="control-room"
      className="h-12 bg-canvas text-ink border-b border-line px-4 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30 print:hidden"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Button variant="ghost" size="sm" icon={Menu} aria-label="Open menu" className="md:hidden" onClick={onMenuClick} />
        <span className="text-sm font-semibold text-ink whitespace-nowrap">KSPG Cockpit</span>
        <span className="text-ink-muted text-sm">/</span>
        <span className="text-sm font-medium text-brand-ink truncate">{moduleTitle}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden lg:flex items-center rounded-md border border-line bg-surface p-0.5 gap-0.5" role="group" aria-label="Workspace persona">
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPersonaChange(p.id)}
              className={cx(
                'px-2.5 py-1 rounded-sm text-xs font-medium transition-colors cursor-pointer',
                persona === p.id ? 'bg-brand-tint text-brand-ink font-semibold shadow-sm' : 'text-ink-muted hover:text-ink'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {(user?.is_superadmin || user?.role_category === 'superadmin') && (
          <Button variant="secondary" size="sm" icon={ShieldAlert} onClick={() => navigate('/admin')}>
            Admin
          </Button>
        )}
        <Button variant="ghost" size="sm" icon={BarChart3} onClick={() => navigate('/sfc/global-dashboard')} className="hidden sm:inline-flex">
          SFC
        </Button>
        <Button variant="ghost" size="sm" icon={Compass} onClick={() => navigate('/')} className="hidden sm:inline-flex">
          Cockpit
        </Button>

        <div className="hidden md:flex items-center gap-2 pl-2 border-l border-line">
          <span className="text-xs font-medium text-ink truncate max-w-[140px]">
            {user?.full_name || user?.username || 'User'}
          </span>
          <Badge tone="info">{roleBadge.label}</Badge>
        </div>

        <Button id="logout-btn" variant="ghost" size="sm" icon={LogOut} onClick={handleLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
