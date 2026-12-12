import { ArrowLeft, Bell, HelpCircle, LogOut, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { Badge, Button } from '../../ui';

interface DwmHeaderProps {
  currentUser?: AuthUser | null;
  roleLabel: string;
  isSuperadmin: boolean;
  onBackToLanding: () => void;
  onNavigateToSuperadmin?: () => void;
  onOpenNotifications: () => void;
  onOpenHelp: () => void;
  onLogout: () => void;
}

export default function DwmHeader({
  currentUser,
  roleLabel,
  isSuperadmin,
  onBackToLanding,
  onNavigateToSuperadmin,
  onOpenNotifications,
  onOpenHelp,
  onLogout,
}: DwmHeaderProps) {
  return (
    <header
      data-theme="control-room"
      className="h-12 bg-canvas text-ink border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBackToLanding}>
          Cockpit
        </Button>
        <span className="text-sm text-ink-muted">/</span>
        <span className="text-sm font-semibold text-ink truncate">Daily Work Management</span>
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
          aria-label="Open DWM guide"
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
