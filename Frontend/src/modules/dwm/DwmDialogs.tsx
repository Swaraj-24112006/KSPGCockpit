import type { AuthUser } from '../../lib/auth';
import { Badge, Banner, Button, Card, Dialog } from '../../ui';
import type { DwmAppDef } from './dwmApps';

export function StagedAppDialog({
  app,
  onRequestAccess,
  onClose,
}: {
  app: DwmAppDef | null;
  onRequestAccess: (appName: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(app)}
      onClose={onClose}
      title={app?.name || 'DWM application'}
      size="md"
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {app && (
            <Button
              variant="primary"
              onClick={() => {
                onClose();
                onRequestAccess(app.name);
              }}
            >
              Request staging access
            </Button>
          )}
        </>
      }
    >
      {app && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge tone="neutral">{app.categoryLabel}</Badge>
            <Badge tone="neutral">Staged for release</Badge>
          </div>

          <p className="text-sm text-ink">{app.description}</p>

          <div>
            <h3 className="text-xs font-medium text-ink-muted mb-2">Included capabilities</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {app.capabilities.map((cap) => (
                <Card key={cap} className="py-2 px-3 text-xs text-ink">
                  {cap}
                </Card>
              ))}
            </div>
          </div>

          <Banner tone="info" title="Deployment status">
            Linked to the plant DWM schema and scheduled to synchronize with Operator Checklist records upon release.
          </Banner>
        </div>
      )}
    </Dialog>
  );
}

export function DwmNotificationsDialog({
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
      title="DWM notifications"
      size="sm"
      footer={<Button variant="primary" onClick={onClose}>Close notifications</Button>}
    >
      <div className="space-y-3">
        <Banner tone="ok" title="Checklist verification connected">
          Operator machine and pokayoke verification service is online.
        </Banner>
        <Banner tone="info" title="Inspection workflows staged">
          First Piece and Last Piece inspection modules are staged for rollout.
        </Banner>
        <Banner tone="info" title="Session active">
          Signed in as {currentUser?.username || 'User'} ({roleLabel}).
        </Banner>
      </div>
    </Dialog>
  );
}

export function DwmHelpDialog({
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
      title="Daily Work Management guide"
      size="md"
      footer={<Button variant="primary" onClick={onClose}>Close guide</Button>}
    >
      <dl className="space-y-2.5 text-sm max-w-prose">
        <div>
          <dt className="font-semibold text-ink">Checklist Verification</dt>
          <dd className="text-ink-muted">Machine and pokayoke check sheets with photo evidence and GPS verification.</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">First Piece Inspection Report</dt>
          <dd className="text-ink-muted">Setup sign-off and dimensional tolerance validation at shift start.</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Last Piece Inspection Report</dt>
          <dd className="text-ink-muted">End-of-batch wear verification before tool changeover.</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Daily Production Report</dt>
          <dd className="text-ink-muted">Consolidated shift volumes, OEE metrics, scrap, and downtime logs.</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Hourly Production</dt>
          <dd className="text-ink-muted">Real-time takt pacing, micro-stops, and bottleneck alerts.</dd>
        </div>
      </dl>
    </Dialog>
  );
}

export function DwmDeniedDialog({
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
      <Banner tone="danger" title="Role permission required">
        Your account does not have permission to open {moduleName || 'Checklist Verification'}. Contact your plant administrator or SuperAdmin.
      </Banner>
    </Dialog>
  );
}
