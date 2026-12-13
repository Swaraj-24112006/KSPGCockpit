import { Compass } from 'lucide-react';
import { Badge, Button } from '../../ui';

interface SuperAdminHeaderProps {
  onNavigateToCockpit: () => void;
}

export function SuperAdminHeader({
  onNavigateToCockpit,
}: SuperAdminHeaderProps) {
  return (
    <header
      data-theme="control-room"
      className="sticky top-0 z-40 h-12 border-b border-line bg-canvas text-ink px-4 flex items-center justify-between gap-3 shrink-0"
    >
      <div className="flex items-center gap-2 min-w-0">
        <Button variant="ghost" size="sm" icon={Compass} onClick={onNavigateToCockpit}>
          Go to cockpit
        </Button>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Badge tone="info">Super Administrator</Badge>
      </div>
    </header>
  );
}
