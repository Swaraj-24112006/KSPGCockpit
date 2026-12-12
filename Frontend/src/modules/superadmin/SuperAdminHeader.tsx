import {
  Shield,
  LayoutDashboard,
  ClipboardCheck,
  Package,
  QrCode,
  BarChart3,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import type { AuthUser } from '../../lib/auth';
import { Badge, Button } from '../../ui';

interface SuperAdminHeaderProps {
  currentUser: AuthUser | null;
  onLogout: () => void;
  onNavigateToCockpit: () => void;
  onNavigateToSfc: () => void;
  onNavigateToMps?: () => void;
  onNavigateToChecklist?: () => void;
  onNavigateToFord?: () => void;
  onNavigateToDailyMd?: () => void;
}

export function SuperAdminHeader({
  currentUser,
  onLogout,
  onNavigateToCockpit,
  onNavigateToSfc,
  onNavigateToMps,
  onNavigateToChecklist,
  onNavigateToFord,
  onNavigateToDailyMd,
}: SuperAdminHeaderProps) {
  return (
    <header
      data-theme="control-room"
      className="sticky top-0 z-40 h-12 border-b border-line bg-canvas text-ink px-4 flex items-center justify-between gap-3 shrink-0"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={onNavigateToCockpit}>
          Back to cockpit
        </Button>
        <div className="hidden sm:flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-danger text-white flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-ink truncate">SuperAdmin governance</span>
        </div>
        <div className="hidden xl:block">
          <Badge tone="ok" dot>Session mesh active</Badge>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto">
        <Button variant="ghost" size="sm" icon={LayoutDashboard} onClick={onNavigateToSfc}>
          Kaizen SFC
        </Button>
        {onNavigateToMps && (
          <Button variant="ghost" size="sm" icon={Package} onClick={onNavigateToMps}>
            MPS
          </Button>
        )}
        {onNavigateToChecklist && (
          <Button variant="ghost" size="sm" icon={ClipboardCheck} onClick={onNavigateToChecklist}>
            Checklist
          </Button>
        )}
        {onNavigateToFord && (
          <Button variant="ghost" size="sm" icon={QrCode} onClick={onNavigateToFord}>
            FG Traceability
          </Button>
        )}
        {onNavigateToDailyMd && (
          <Button variant="ghost" size="sm" icon={BarChart3} onClick={onNavigateToDailyMd}>
            Daily MD
          </Button>
        )}

        <div className="hidden md:flex items-center gap-2 pl-2 ml-1 border-l border-line">
          <div className="text-right leading-tight">
            <div className="text-xs font-semibold text-ink">
              {currentUser?.full_name || currentUser?.username}
            </div>
            <div className="text-xs text-danger-ink">SuperAdmin root</div>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={LogOut}
          onClick={onLogout}
          aria-label="Sign out"
        >
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
