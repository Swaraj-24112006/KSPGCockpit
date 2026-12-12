import { ArrowLeft, LogOut, QrCode } from 'lucide-react';
import { AuthUser } from '../../lib/auth';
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
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Cockpit Integration Header */}
      <header
        data-theme="control-room"
        className="h-12 border-b border-line bg-canvas text-ink px-4 sm:px-6 flex items-center justify-between sticky top-0 z-50"
      >
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={onBackToLanding}
            title="Return to KSPG Cockpit"
          >
            Back to Cockpit
          </Button>
          <div className="flex items-center gap-2 min-w-0">
            <QrCode className="w-4 h-4 text-brand shrink-0 hidden sm:inline" strokeWidth={1.75} />
            <h1 className="text-sm font-semibold text-ink truncate">
              Ford FG Traceability &amp; Dispatch
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {currentUser?.is_superadmin && (
            <Badge tone="danger" className="hidden sm:inline-flex">
              SuperAdmin Master
            </Badge>
          )}

          {onNavigateToSuperadmin && currentUser?.is_superadmin && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateToSuperadmin}
              title="Return to SuperAdmin Control Center"
            >
              SuperAdmin
            </Button>
          )}

          <span className="text-xs text-ink-muted hidden sm:inline">
            {currentUser?.full_name || currentUser?.username}
          </span>
          <Button
            variant="ghost"
            size="sm"
            icon={LogOut}
            onClick={onLogout}
            title="Logout"
            aria-label="Logout"
          />
        </div>
      </header>

      {/* Ford Traceability Module Workspace */}
      <div className="flex-1 flex flex-col min-h-0">
        <FordTraceabilityModule
          embedded={true}
          showSidebar={true}
          apiBaseUrl={FORD_API_URL}
          className="flex-1 rounded-none border-0"
        />
      </div>
    </div>
  );
}
