import type { AuthUser } from '../../lib/auth';
import { Banner, Button, Dialog } from '../../ui';

export function NotificationsDialog({
  open,
  onClose,
  currentUser,
  roleLabel,
}: {
  open: boolean;
  onClose: () => void;
  currentUser?: AuthUser | null;
  roleLabel: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="System notifications"
      size="sm"
      footer={<Button variant="primary" onClick={onClose}>Close notifications</Button>}
    >
      <div className="space-y-3">
        <Banner tone="ok" title="Shop floor services operational">
          Kaizen, PPSR 8D, 5S auditing, red flags, and safety tracking services are online.
        </Banner>
        <Banner tone="info" title="Session active">
          Signed in as {currentUser?.username || 'User'} ({roleLabel}).
        </Banner>
      </div>
    </Dialog>
  );
}

export function HelpDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Workspace guide"
      size="md"
      footer={<Button variant="primary" onClick={onClose}>Close guide</Button>}
    >
      <div className="space-y-3 max-w-prose">
        <dl className="space-y-2.5 text-sm">
          <div>
            <dt className="font-semibold text-ink">Shop Floor Control (SFC)</dt>
            <dd className="text-ink-muted">
              Kaizen continuous improvement, PPSR 8D root-cause sheets, 5S audits, red flags, and safety incidents.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Daily Work Management (DWM)</dt>
            <dd className="text-ink-muted">
              Operator machine checklists, first and last piece inspections, and daily or hourly shift tracking.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">MPS Supply Chain (SCM)</dt>
            <dd className="text-ink-muted">
              Weekly MRP planning, BOM schedules, vendor deliveries, stock snapshots, and production loss reviews under the SCM tab.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Ford FG Traceability</dt>
            <dd className="text-ink-muted">
              Four-station finished-goods barcode and Mother QR packaging, dispatch, sister-plant marriage, and QA recalls.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">NCM Quarantine Control</dt>
            <dd className="text-ink-muted">
              Non-conforming material quarantine scanning, SLA ageing dwell tracking, CFT disposition review, cryptographic QA sign-off, and exit gate interlock.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">Daily MD Report &amp; Executive MIS (SCM)</dt>
            <dd className="text-ink-muted">
              14-view plant executive reporting, Morning Meeting Plan, Shift Plan vs Actual, Data Hub uploads, Team Leader shift actuals, 6-stage workflow approvals, 4M deviations, RMPM, CRM rollover, and manpower tracking under the SCM tab.
            </dd>
          </div>
        </dl>
      </div>
    </Dialog>
  );
}

export function AccessDeniedDialog({
  moduleName,
  onClose,
}: {
  moduleName: string | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(moduleName)}
      onClose={onClose}
      title="Access not available to you"
      size="sm"
      footer={<Button variant="primary" onClick={onClose}>Close message</Button>}
    >
      <div className="space-y-3">
        <Banner tone="danger" title="Role permission required">
          Your account is not assigned access to {moduleName || 'this module'}. Contact your plant administrator or SuperAdmin to request access.
        </Banner>
      </div>
    </Dialog>
  );
}
