import type { AuthUser } from '../../lib/auth';
import { Badge, Banner, Button, Dialog } from '../../ui';

interface SfcDashboardModalsProps {
  toastMessage: string | null;
  onDismissToast: () => void;
  showNotifications: boolean;
  onCloseNotifications: () => void;
  showHelp: boolean;
  onCloseHelp: () => void;
  approvedKaizens: number;
  activePpsrCount: number;
  openRedFlagsCount: number;
  openSafetyCount: number;
  currentUser?: AuthUser | null;
  roleLabel: string;
}

export function SfcDashboardModals({
  toastMessage,
  onDismissToast,
  showNotifications,
  onCloseNotifications,
  showHelp,
  onCloseHelp,
  approvedKaizens,
  activePpsrCount,
  openRedFlagsCount,
  openSafetyCount,
  currentUser,
  roleLabel,
}: SfcDashboardModalsProps) {
  return (
    <>
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm">
          <Banner
            tone="info"
            action={
              <Button variant="ghost" size="sm" onClick={onDismissToast}>
                Dismiss
              </Button>
            }
          >
            {toastMessage}
          </Banner>
        </div>
      )}

      <Dialog
        open={showNotifications}
        onClose={onCloseNotifications}
        title="SFC system status"
        size="sm"
        footer={
          <Button variant="primary" size="sm" onClick={onCloseNotifications}>
            Close
          </Button>
        }
      >
        <div className="space-y-3">
          <Banner tone="ok" title="Kaizen and PPSR engines operational">
            {approvedKaizens} Kaizens approved and {activePpsrCount} active PPSR 8D reports.
          </Banner>
          <Banner tone={openRedFlagsCount > 0 || openSafetyCount > 0 ? 'warn' : 'ok'} title="Red flags and safety">
            {openRedFlagsCount} open red flag alerts and {openSafetyCount} active safety hazards.
          </Banner>
          <div className="rounded-md border border-line bg-sunken p-3 flex items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">
              Signed in as <strong className="font-semibold text-ink">{currentUser?.username || 'User'}</strong>
            </span>
            <Badge tone="info">{roleLabel}</Badge>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={showHelp}
        onClose={onCloseHelp}
        title="SFC suite overview"
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={onCloseHelp}>
            Close
          </Button>
        }
      >
        <ul className="space-y-2.5 text-sm text-ink-muted">
          <li>
            <strong className="font-semibold text-ink">Kaizen tracker:</strong> Continuous improvement suggestions, ROI auditing, and committee reviews.
          </li>
          <li>
            <strong className="font-semibold text-ink">PPSR (8D):</strong> Practical Problem Solving Reports with 5-Whys root-cause and containment tracking.
          </li>
          <li>
            <strong className="font-semibold text-ink">5S auditing:</strong> Workplace organization scoring across Sort, Set in Order, Shine, Standardize, and Sustain.
          </li>
          <li>
            <strong className="font-semibold text-ink">Red flags:</strong> Rapid line-stop alert escalation and defect containment resolution.
          </li>
          <li>
            <strong className="font-semibold text-ink">Safety desk:</strong> Unsafe acts and conditions logging, near-misses, and CAPA closure.
          </li>
        </ul>
      </Dialog>
    </>
  );
}
