import { NCM_ROLE_DEFINITIONS, getNcmRoleBadge, type NcmRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Banner, Button, Card, Dialog, Field, Select } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminNcmRoleModalProps {
  open: boolean;
  user: UserRow | null;
  selectedRole: string;
  selectedMf: string;
  saving: boolean;
  onSelectRole: (role: string) => void;
  onSelectMf: (mf: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function SuperAdminNcmRoleModal({
  open,
  user,
  selectedRole,
  selectedMf,
  saving,
  onSelectRole,
  onSelectMf,
  onClose,
  onConfirm,
}: SuperAdminNcmRoleModalProps) {
  const ncmRole = user?.module_roles?.find((r) => r.module_code === 'ncm');
  const currentBadge =
    ncmRole && ncmRole.role_name !== 'none'
      ? getNcmRoleBadge(ncmRole.role_name as NcmRole)
      : null;

  return (
    <Dialog
      open={Boolean(open && user)}
      onClose={onClose}
      title="Assign NCM quarantine role & scope"
      size="md"
      footer={
        user && (
          <>
            <Button variant="secondary" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="button" loading={saving} onClick={onConfirm}>
              {saving ? 'Saving...' : 'Confirm role assignment'}
            </Button>
          </>
        )
      }
    >
      {user && (
        <div className="space-y-3">
          <Card className="bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-ink">{user.full_name || user.username}</div>
              <div className="text-xs text-ink-muted mt-0.5">
                Emp ID: <span className="font-code text-ink">{user.employee_id}</span> · Primary MF:{' '}
                <span className="font-medium text-brand-ink">{user.mini_factory || 'MF1'}</span> · Dept:{' '}
                {user.department || 'Production'}
              </div>
            </div>
            {currentBadge ? (
              <Badge tone={getRoleBadgeTone('ncm', ncmRole?.role_name || 'none')}>
                Current: {currentBadge.label}
              </Badge>
            ) : (
              <Badge tone="neutral">Current: Unassigned</Badge>
            )}
          </Card>

          <Banner tone="info">
            Assigned NCM roles are synced via signed Cockpit JWT claims into the NCM backend on port 8007.
          </Banner>

          <div className="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
            {NCM_ROLE_DEFINITIONS.map((def) => {
              const active = selectedRole === def.id;
              const tone = getRoleBadgeTone('ncm', def.id);
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onSelectRole(def.id)}
                  className={cx(
                    'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                    active ? 'border-brand bg-brand-tint/40' : 'border-line bg-surface hover:bg-sunken'
                  )}
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{def.label}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{def.description}</div>
                  </div>
                  <Badge tone={active ? tone : 'neutral'}>{active ? 'Selected' : 'Select'}</Badge>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onSelectRole('none')}
              className={cx(
                'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                selectedRole === 'none' ? 'border-danger bg-danger-tint/40' : 'border-line bg-surface hover:bg-sunken'
              )}
            >
              <div>
                <div className="text-sm font-semibold text-ink">Revoke access (No access)</div>
                <div className="text-xs text-ink-muted mt-0.5">
                  Remove user access to NCM Quarantine &amp; Quality Control.
                </div>
              </div>
              <Badge tone={selectedRole === 'none' ? 'danger' : 'neutral'}>
                {selectedRole === 'none' ? 'Selected' : 'Select'}
              </Badge>
            </button>
          </div>

          <Field
            label="Mini-factory / line scope"
            hint="Default shopfloor scope attached to the NCM role assignment."
          >
            <Select value={selectedMf} onChange={(e) => onSelectMf(e.target.value)}>
              <option value="MF1">MF1 — Mini-Factory 1</option>
              <option value="MF2">MF2 — Mini-Factory 2</option>
              <option value="MF3">MF3 — Mini-Factory 3</option>
              <option value="M/C">M/C — Machining</option>
              <option value="ALL">ALL — Plant-wide scope</option>
            </Select>
          </Field>
        </div>
      )}
    </Dialog>
  );
}
