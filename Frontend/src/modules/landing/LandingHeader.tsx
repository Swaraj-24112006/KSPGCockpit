import { Bell, HelpCircle, LogOut, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { Badge, Button } from '../../ui';

interface LandingHeaderProps {
  currentUser?: AuthUser | null;
  roleLabel: string;
  isSuperadmin: boolean;
  onLaunchSFC: () => void;
  onLaunchDWM: () => void;
  onLaunchMPS: () => void;
  onLaunchFord?: () => void;
  onLaunchDailyMd?: () => void;
  onShowStagedNotice: (moduleName: string) => void;
  onNavigateToSuperadmin?: () => void;
  onOpenNotifications: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
}

export default function LandingHeader({
  currentUser,
  roleLabel,
  isSuperadmin,
  onLaunchSFC,
  onLaunchDWM,
  onLaunchMPS,
  onLaunchFord,
  onLaunchDailyMd,
  onShowStagedNotice,
  onNavigateToSuperadmin,
  onOpenNotifications,
  onOpenHelp,
  onLogout,
}: LandingHeaderProps) {
  return (
    <header
      data-theme="control-room"
      className="h-12 bg-canvas text-ink border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30"
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-sm font-semibold text-ink whitespace-nowrap">KSPG Cockpit</span>
          <span className="text-sm text-ink-muted">/</span>
          <span className="text-sm text-ink-muted whitespace-nowrap">Workspaces</span>
        </div>

        <nav className="hidden xl:flex items-center gap-0.5" aria-label="Module shortcuts">
          <Button variant="ghost" size="sm" onClick={onLaunchSFC}>
            SFC
          </Button>
          <Button id="nav-dwm-btn" variant="ghost" size="sm" onClick={onLaunchDWM}>
            DWM
          </Button>
          <Button variant="ghost" size="sm" onClick={onLaunchMPS}>
            MPS
          </Button>
          <Button id="nav-ford-btn" variant="ghost" size="sm" onClick={() => onLaunchFord?.()}>
            Ford
          </Button>
          <Button id="nav-daily-md-btn" variant="ghost" size="sm" onClick={() => onLaunchDailyMd?.()}>
            MD Report
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onShowStagedNotice('Quality and Metrology')}>
            Quality
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onShowStagedNotice('TPM Maintenance')}>
            Maintenance
          </Button>
        </nav>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {currentUser && (
          <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-line">
            <span className="text-xs font-medium text-ink truncate max-w-36">
              {currentUser.full_name || currentUser.username}
            </span>
            <Badge tone="info">{roleLabel}</Badge>
          </div>
        )}

        {isSuperadmin && (
          <Button variant="secondary" size="sm" icon={ShieldCheck} onClick={onNavigateToSuperadmin}>
            Open SuperAdmin
          </Button>
        )}

        <Button
          variant="ghost"
          size="sm"
          icon={Bell}
          aria-label="Open notifications"
          onClick={onOpenNotifications}
        >
          <span className="hidden md:inline">Notifications</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          icon={HelpCircle}
          aria-label="Open help guide"
          onClick={onOpenHelp}
        >
          <span className="hidden md:inline">Help</span>
        </Button>

        <Button variant="ghost" size="sm" icon={LogOut} onClick={onLogout}>
          Sign out
        </Button>
      </div>
    </header>
  );
}
