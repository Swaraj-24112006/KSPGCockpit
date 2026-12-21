import React from 'react';
import { Bell, Compass, Menu, ShieldAlert } from 'lucide-react';
import { Badge, Button } from '../../../ui';
import { useNcmApi } from '../context/NcmApiContext';
import { NCM_ROLE_LABELS } from './theme';

interface NcmHeaderProps {
  onBackToLanding: () => void;
  onNavigateToSuperadmin?: () => void;
  onOpenNotifications: () => void;
  onOpenMobileSidebar: () => void;
}

export const NcmHeader: React.FC<NcmHeaderProps> = ({
  onBackToLanding,
  onNavigateToSuperadmin,
  onOpenNotifications,
  onOpenMobileSidebar,
}) => {
  const { currentUser, ncmMe, unreadCount } = useNcmApi();

  const isSuperadmin = Boolean(
    currentUser?.is_superadmin ||
      currentUser?.role_category === 'superadmin' ||
      ncmMe?.is_superadmin
  );

  const displayName =
    currentUser?.full_name ||
    ncmMe?.username ||
    currentUser?.username ||
    'Operator';

  const roleMeta = ncmMe ? NCM_ROLE_LABELS[ncmMe.ncm_role] : null;
  const roleLabel = isSuperadmin
    ? 'SuperAdmin'
    : roleMeta
      ? roleMeta.label
      : ncmMe?.ncm_role || 'Authenticated';

  const plantLabel = ncmMe?.plant_id || currentUser?.plant || 'Plant';

  return (
    <header
      data-theme="control-room"
      className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="ghost"
          size="sm"
          icon={Menu}
          onClick={onOpenMobileSidebar}
          className="lg:hidden"
          aria-label="Open NCM menu"
        />
        <Button variant="ghost" size="sm" icon={Compass} onClick={onBackToLanding}>
          Go to cockpit
        </Button>
        <span className="hidden md:inline text-xs text-ink-muted truncate">
          NCM Quarantine Control · {plantLabel}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          icon={Bell}
          onClick={onOpenNotifications}
          aria-label="Open live role alerts"
        >
          <span className="hidden sm:inline">Alerts</span>
          {unreadCount > 0 && (
            <Badge tone="danger">{unreadCount > 99 ? '99+' : unreadCount}</Badge>
          )}
        </Button>

        <span className="hidden lg:inline text-xs text-ink-muted truncate max-w-[160px]">
          {displayName}
        </span>

        <Badge tone={isSuperadmin ? 'info' : 'ok'}>
          {roleLabel}
          {ncmMe?.badge_id ? ` · ${ncmMe.badge_id}` : ''}
        </Badge>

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
  );
};
