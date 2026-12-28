import { FIVE_S_ROLE_DEFINITIONS, getFiveSRoleBadge, type FiveSRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Banner, Button, Card, Dialog } from '../../ui';
import {
  SuperAdminFiveSScopeFields,
  applyFiveSRoleScopeDefaults,
} from './SuperAdminFiveSScopeFields';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminFiveSRoleModalProps {
  open: boolean;
  user: UserRow | null;
  selectedRole: string;
  selectedMf: string;
  selectedShift: string;
  saving: boolean;
  onSelectRole: (role: string) => void;
  onSelectMf: (mf: string) => void;
  onSelectShift: (shift: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function SuperAdminFiveSRoleModal({
  open,
  user,
  selectedRole,
  selectedMf,
  selectedShift,
  saving,
  onSelectRole,
  onSelectMf,
  onSelectShift,
  onClose,
  onConfirm,
}: SuperAdminFiveSRoleModalProps) {
  const fsR = user?.module_roles?.find((r) => r.module_code === 'fives');
  const currentBadge = fsR && fsR.role_name !== 'none' ? getFiveSRoleBadge(fsR.role_name as FiveSRole) : null;

  const handleSelectRole = (nextRole: string) => {
    if (!user) {
      onSelectRole(nextRole);
      return;
    }
    const nextScope = applyFiveSRoleScopeDefaults(
      nextRole,
      selectedMf,
      selectedShift,
      user.mini_factory || 'MF1',
      selectedRole
    );
    onSelectRole(nextRole);
    onSelectMf(nextScope.mf);
    onSelectShift(nextScope.shift);
  };

  return (
    <Dialog
      open={Boolean(open && user)}
      onClose={onClose}
      title="Assign 5S Central role & scope"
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
        <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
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
              <Badge tone={getRoleBadgeTone('fives', fsR?.role_name || 'none')}>
                Current: {currentBadge.label}
              </Badge>
            ) : (
              <Badge tone="neutral">Current: Unassigned</Badge>
            )}
          </Card>

          <Banner tone="info">
            Cockpit SuperAdmin is the single source of truth for 5S roles, factories, and shifts. Saving immediately updates login claims and synchronizes 5S shift assignments.
          </Banner>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FIVE_S_ROLE_DEFINITIONS.map((def) => {
              const active = selectedRole === def.id;
              const tone = getRoleBadgeTone('fives', def.id);
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => handleSelectRole(def.id)}
                  className={cx(
                    'w-full text-left rounded-lg border px-3 py-2 flex items-start justify-between gap-2 cursor-pointer transition-colors',
                    active ? 'border-brand bg-brand-tint/40' : 'border-line bg-surface hover:bg-sunken'
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink">{def.label}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{def.description}</div>
                  </div>
                  <Badge tone={active ? tone : 'neutral'}>{active ? 'Selected' : 'Select'}</Badge>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSelectRole('none')}
            className={cx(
              'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
              selectedRole === 'none' ? 'border-danger bg-danger-tint/40' : 'border-line bg-surface hover:bg-sunken'
            )}
          >
            <div>
              <div className="text-sm font-semibold text-ink">Revoke access (No access)</div>
              <div className="text-xs text-ink-muted mt-0.5">
                Hide 5S Central from this user and deactivate their 5S shift assignments.
              </div>
            </div>
            <Badge tone={selectedRole === 'none' ? 'danger' : 'neutral'}>
              {selectedRole === 'none' ? 'Selected' : 'Select'}
            </Badge>
          </button>

          <SuperAdminFiveSScopeFields
            role={selectedRole}
            mfValue={selectedMf}
            shiftValue={selectedShift}
            onChangeMf={onSelectMf}
            onChangeShift={onSelectShift}
          />
        </div>
      )}
    </Dialog>
  );
}
