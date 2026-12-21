import { useEffect, useRef } from 'react';
import { Compass, ShieldAlert } from 'lucide-react';
import { getAccessToken, type AuthUser } from '../../lib/auth';
import {
  getDailyMdRoleBadge,
  getUserDailyMdMiniFactory,
  getUserDailyMdRole,
  hasModuleAccess,
} from '../../lib/rbac';
import AccessDeniedModal from '../../shared/components/AccessDeniedModal';
import { Badge, Button } from '../../ui';
import { DASHBOARD_MARKUP } from './dashboardMarkup';
import { bootDashboardEngine } from './dashboardEngine';
import './daily-md.css';

export interface DailyMdModuleProps {
  currentUser: AuthUser | null;
  onBackToLanding: () => void;
  onLogout: () => void;
  onNavigateToSuperadmin?: () => void;
}

const DAILY_MD_API_URL = import.meta.env.VITE_DAILY_MD_API_URL || '/api/daily-md';

export default function DailyMdModule({
  currentUser,
  onBackToLanding,
  onNavigateToSuperadmin,
}: DailyMdModuleProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dailyMdRole = getUserDailyMdRole(currentUser);
  const dailyMdMf = getUserDailyMdMiniFactory(currentUser);
  const isSuperadmin = Boolean(
    currentUser?.is_superadmin || currentUser?.role_category === 'superadmin',
  );

  const permitted =
    isSuperadmin || (hasModuleAccess(currentUser, 'daily_md') && dailyMdRole !== 'none');

  useEffect(() => {
    if (!permitted || !containerRef.current) return;
    let active = true;
    let cleanup: (() => void) | undefined;

    const root = containerRef.current;
    root.innerHTML = DASHBOARD_MARKUP;

    bootDashboardEngine({
      apiBaseUrl: DAILY_MD_API_URL,
      getAccessToken,
      role: dailyMdRole,
      miniFactory: dailyMdMf,
      rootElement: root,
      username: currentUser?.username || '',
      fullName: currentUser?.full_name || currentUser?.username || '',
      isSuperadmin,
    }).then((dispose) => {
      if (active) {
        cleanup = dispose;
      } else {
        dispose?.();
      }
    });

    return () => {
      active = false;
      cleanup?.();
      root.innerHTML = '';
    };
  }, [permitted, dailyMdRole, dailyMdMf, isSuperadmin, currentUser?.username, currentUser?.full_name]);

  if (!permitted) {
    return (
      <AccessDeniedModal
        isOpen={true}
        moduleName="Daily MD Report & Executive MIS"
        onClose={onBackToLanding}
        onBackToDashboard={onBackToLanding}
      />
    );
  }

  const roleBadge = getDailyMdRoleBadge(dailyMdRole);
  const badgeTone =
    dailyMdRole === 'coordinator' ||
    dailyMdRole === 'plant_head' ||
    dailyMdRole === 'operation_head' ||
    dailyMdRole === 'superadmin'
      ? 'info'
      : dailyMdRole === 'demand_planner' || dailyMdRole === 'shift_supervisor'
        ? 'warn'
        : 'ok';
  const showMfBadge =
    (dailyMdRole === 'mf_manager' ||
      dailyMdRole === 'team_leader' ||
      dailyMdRole === 'production_coordinator') &&
    Boolean(dailyMdMf && dailyMdMf !== 'ALL');

  return (
    <div className="h-screen flex flex-col bg-canvas text-ink overflow-hidden">
      <header
        data-theme="control-room"
        className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-50"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="ghost" size="sm" icon={Compass} onClick={onBackToLanding}>
            Go to cockpit
          </Button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge tone={badgeTone}>
            {roleBadge.label}
          </Badge>
          {showMfBadge && (
            <Badge tone="neutral">{dailyMdMf} scope</Badge>
          )}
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

      <div ref={containerRef} className="daily-md-root light-mode flex-1 min-h-0" />
    </div>
  );
}
