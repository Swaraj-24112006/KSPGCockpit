import { Compass, ShieldAlert } from 'lucide-react';
import { Badge, Button } from '../../ui';

interface DwmHeaderProps {
  roleLabel: string;
  isSuperadmin: boolean;
  onBackToLanding: () => void;
  onNavigateToSuperadmin?: () => void;
}

export default function DwmHeader({
  roleLabel,
  isSuperadmin,
  onBackToLanding,
  onNavigateToSuperadmin,
}: DwmHeaderProps) {
  return (
    <header
      data-theme="control-room"
      className="h-12 bg-canvas text-ink border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Button variant="ghost" size="sm" icon={Compass} onClick={onBackToLanding}>
          Go to cockpit
        </Button>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Badge tone="info">{roleLabel}</Badge>

        {isSuperadmin && (
          <Button variant="secondary" size="sm" icon={ShieldAlert} onClick={onNavigateToSuperadmin}>
            SuperAdmin
          </Button>
        )}
      </div>
    </header>
  );
}
