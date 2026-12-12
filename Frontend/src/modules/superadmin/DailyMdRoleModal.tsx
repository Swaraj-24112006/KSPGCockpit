import { DAILY_MD_ROLE_DEFINITIONS, getDailyMdRoleBadge, type DailyMdRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Button, Card, Dialog, Field, Select } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface DailyMdRoleModalProps {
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

export function DailyMdRoleModal({
  open,
  user,
  selectedRole,
  selectedMf,
  saving,
  onSelectRole,
  onSelectMf,
  onClose,
  onConfirm,
}: DailyMdRoleModalProps) {
  const dmRole = user?.module_roles?.find((r) => r.module_code === 'daily_md');
  const currentBadge = dmRole && dmRole.role_name !== 'none' ? getDailyMdRoleBadge(dmRole.role_name as DailyMdRole) : null;

  return (
    <Dialog
      open={Boolean(open && user)}
      onClose={onClose}
      title="Assign Daily MD report role"
      size="md"
      footer={
        user && (
          <>
            <Button variant="secondary" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant={selectedRole === 'none' ? 'danger' : 'primary'}
              type="button"
              loading={saving}
              onClick={onConfirm}
            >
              {saving ? 'Saving...' : 'Confirm role assignment'}
            </Button>
          </>
        )
      }
    >
      {user && (
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          <Card className="bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-ink">{user.full_name || user.username}</div>
              <div className="text-xs text-ink-muted mt-0.5">
                Emp ID: <span className="font-code text-ink">{user.employee_id}</span> · User MF:{' '}
                <span className="font-medium text-brand-ink">{user.mini_factory || 'MF1'}</span>
              </div>
            </div>
            {currentBadge ? (
              <Badge tone={getRoleBadgeTone('daily_md', dmRole?.role_name || 'none')}>
                Current: {currentBadge.label}
              </Badge>
            ) : (
              <Badge tone="neutral">Current: Unassigned</Badge>
            )}
          </Card>

          <div className="space-y-2">
            {DAILY_MD_ROLE_DEFINITIONS.map((def) => {
              const active = selectedRole === def.id;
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
                  <Badge tone={active ? 'info' : 'neutral'}>{active ? 'Selected' : 'Select'}</Badge>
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
                <div className="text-sm font-semibold text-ink">Revoke Daily MD Report role</div>
                <div className="text-xs text-ink-muted mt-0.5">Remove Daily MD Report module access for this user.</div>
              </div>
              <Badge tone={selectedRole === 'none' ? 'danger' : 'neutral'}>
                {selectedRole === 'none' ? 'Selected' : 'Revoke'}
              </Badge>
            </button>
          </div>

          {selectedRole !== 'none' && (
            <Field
              label={`Mini-factory access scope ${selectedRole === 'mf_manager' ? '(required for MF Manager)' : ''}`}
            >
              <Select value={selectedMf} onChange={(e) => onSelectMf(e.target.value)}>
                <option value="MF1">MF1 (Mini-Factory 1 only)</option>
                <option value="MF2">MF2 (Mini-Factory 2 only)</option>
                <option value="MF3">MF3 (Mini-Factory 3 only)</option>
                <option value="M/C">M/C (Machining only)</option>
                <option value="ALL">ALL (All Mini-Factories)</option>
              </Select>
            </Field>
          )}
        </div>
      )}
    </Dialog>
  );
}
