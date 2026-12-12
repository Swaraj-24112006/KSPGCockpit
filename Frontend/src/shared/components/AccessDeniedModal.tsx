import { ArrowLeft, Lock } from 'lucide-react';
import { Badge, Banner, Button, Dialog } from '../../ui';

export interface AccessDeniedModalProps {
  isOpen: boolean;
  moduleName: string;
  onClose: () => void;
  message?: string;
  onBackToDashboard?: () => void;
}

export default function AccessDeniedModal({
  isOpen,
  moduleName,
  onClose,
  message,
  onBackToDashboard,
}: AccessDeniedModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Access not available to you"
      size="sm"
      footer={
        <>
          {onBackToDashboard && (
            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() => {
                onClose();
                onBackToDashboard();
              }}
            >
              Dashboard
            </Button>
          )}
          <Button variant="danger" onClick={onClose}>
            OK, understood
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge tone="danger">
            <Lock className="w-3 h-3 mr-1" aria-hidden="true" />
            Role-based restriction
          </Badge>
          <Badge tone="neutral">Authorization required</Badge>
        </div>

        <Banner tone="danger" title="Restricted access">
          {message || (
            <>
              You do not have permission to access the <span className="font-semibold">{moduleName}</span> module. Your account currently has <span className="font-semibold">No Access</span> for this section.
            </>
          )}
        </Banner>

        <p className="text-xs text-ink-muted leading-relaxed">
          If you require authorization for this module, contact your Plant Administrator or SuperAdmin.
        </p>
      </div>
    </Dialog>
  );
}
