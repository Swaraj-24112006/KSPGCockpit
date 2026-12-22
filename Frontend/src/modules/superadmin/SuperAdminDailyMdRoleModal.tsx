import { DAILY_MD_ROLE_DEFINITIONS, getDailyMdRoleBadge, type DailyMdRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Banner, Button, Card, Dialog, Field, Select } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminDailyMdRoleModalProps {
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

export function SuperAdminDailyMdRoleModal({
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
}: SuperAdminDailyMdRoleModalProps) {
  const dmR = user?.module_roles?.find((r) => r.module_code === 'daily_md');
  const currentBadge = dmR && dmR.role_name !== 'none' ? getDailyMdRoleBadge(dmR.role_name as DailyMdRole) : null;

  return (
    <Dialog
      open={Boolean(open && user)}
      onClose={onClose}
      title="Assign Daily MD Report role & scope"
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
              <Badge tone={getRoleBadgeTone('daily_md', dmR?.role_name || 'none')}>
                Current: {currentBadge.label}
              </Badge>
            ) : (
              <Badge tone="neutral">Current: Unassigned</Badge>
            )}
          </Card>

          <Banner tone="info">
            Plant-wide roles see ALL Mini-Factories and Shifts. MF Managers and Production Coordinators are scoped to one Mini-Factory. Shift Supervisors are scoped to Shift A, B, or C. Team Leaders are scoped to both one Mini-Factory and one Shift.
          </Banner>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DAILY_MD_ROLE_DEFINITIONS.map((def) => {
              const active = selectedRole === def.id;
              const tone = getRoleBadgeTone('daily_md', def.id);
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onSelectRole(def.id)}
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
            onClick={() => onSelectRole('none')}
            className={cx(
              'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
              selectedRole === 'none' ? 'border-danger bg-danger-tint/40' : 'border-line bg-surface hover:bg-sunken'
            )}
          >
            <div>
              <div className="text-sm font-semibold text-ink">Revoke access (No access)</div>
              <div className="text-xs text-ink-muted mt-0.5">
                Remove user access to the Daily MD Report workspace.
              </div>
            </div>
            <Badge tone={selectedRole === 'none' ? 'danger' : 'neutral'}>
              {selectedRole === 'none' ? 'Selected' : 'Select'}
            </Badge>
          </button>

          <Field
            label="Mini-Factory working scope"
            hint={
              ['data_admin', 'plant_head', 'operation_head', 'production_planner', 'shift_supervisor'].includes(selectedRole)
                ? 'This role operates plant-wide across ALL Mini-Factories.'
                : 'Applies to Mini-Factory scoped roles (MF Manager, Production Coordinator, and Team Leader).'
            }
          >
            <Select
              disabled={['data_admin', 'plant_head', 'operation_head', 'production_planner', 'shift_supervisor', 'none'].includes(selectedRole)}
              value={
                ['data_admin', 'plant_head', 'operation_head', 'production_planner', 'shift_supervisor'].includes(selectedRole)
                  ? 'ALL'
                  : selectedMf === 'ALL'
                    ? 'MF1'
                    : selectedMf
              }
              onChange={(e) => onSelectMf(e.target.value)}
            >
              <option value="MF1">MF1 — Mini-Factory 1</option>
              <option value="MF2">MF2 — Mini-Factory 2</option>
              <option value="MF3">MF3 — Mini-Factory 3</option>
              <option value="M/C">M/C — Machining</option>
              <option value="ALL">ALL — All Mini-Factories</option>
            </Select>
          </Field>

          {['shift_supervisor', 'team_leader'].includes(selectedRole) && (
            <Field
              label="Assigned shift scope"
              hint="Shift Supervisors and Team Leaders operate strictly within their assigned Shift (A, B, or C)."
            >
              <Select value={selectedShift === 'ALL' ? 'A' : selectedShift} onChange={(e) => onSelectShift(e.target.value)}>
                <option value="A">Shift A</option>
                <option value="B">Shift B</option>
                <option value="C">Shift C</option>
              </Select>
            </Field>
          )}
        </div>
      )}
    </Dialog>
  );
}
