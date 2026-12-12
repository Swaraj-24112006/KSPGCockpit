import { MPS_ROLE_DEFINITIONS, getMpsRoleBadge, type MpsRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Banner, Button, Card, Dialog } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminMpsRoleModalProps {
  showMpsModal: boolean;
  setShowMpsModal: (v: boolean) => void;
  selectedUserForMps: UserRow | null;
  newMpsRole: string;
  setNewMpsRole: (v: string) => void;
  updatingMpsUserId: number | null;
  mpsSuccessToast: string | null;
  handleAssignMpsRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminMpsRoleModal({
  showMpsModal,
  setShowMpsModal,
  selectedUserForMps,
  newMpsRole,
  setNewMpsRole,
  updatingMpsUserId,
  mpsSuccessToast,
  handleAssignMpsRole,
}: SuperAdminMpsRoleModalProps) {
  const mpsR = selectedUserForMps?.module_roles?.find((r) => r.module_code === 'mps');
  const currentBadge = mpsR && mpsR.role_name !== 'none' ? getMpsRoleBadge(mpsR.role_name as MpsRole) : null;

  return (
    <>
      <Dialog
        open={Boolean(showMpsModal && selectedUserForMps)}
        onClose={() => setShowMpsModal(false)}
        title="Assign MPS role"
        size="md"
        footer={
          selectedUserForMps && (
            <>
              <Button variant="secondary" type="button" onClick={() => setShowMpsModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="button"
                loading={updatingMpsUserId === selectedUserForMps.id}
                onClick={() => handleAssignMpsRole(selectedUserForMps, newMpsRole)}
              >
                {updatingMpsUserId === selectedUserForMps.id ? 'Saving...' : 'Confirm role assignment'}
              </Button>
            </>
          )
        }
      >
        {selectedUserForMps && (
          <div className="space-y-3">
            <Card className="bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">
                  {selectedUserForMps.full_name || selectedUserForMps.username}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  Emp ID: <span className="font-code text-ink">{selectedUserForMps.employee_id}</span> · Scope:{' '}
                  <span className="font-medium text-brand-ink">{selectedUserForMps.mini_factory || 'MF1'}</span> · Dept:{' '}
                  {selectedUserForMps.department || '—'}
                </div>
              </div>
              {currentBadge ? (
                <Badge tone={getRoleBadgeTone('mps', mpsR?.role_name || 'none')}>
                  Current: {currentBadge.label}
                </Badge>
              ) : (
                <Badge tone="neutral">Current: Unassigned</Badge>
              )}
            </Card>

            <Banner tone="ok">
              All four designated roles currently possess full access to MPS screens, plans, forecasts, freeze controls, and data.
            </Banner>

            <div className="space-y-2">
              {MPS_ROLE_DEFINITIONS.map((def) => {
                const isSelected = newMpsRole === def.id;
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => setNewMpsRole(def.id)}
                    className={cx(
                      'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                      isSelected ? 'border-brand bg-brand-tint/40' : 'border-line bg-surface hover:bg-sunken'
                    )}
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink">{def.label}</div>
                      <div className="text-xs text-ink-muted mt-0.5">{def.description}</div>
                    </div>
                    <Badge tone={isSelected ? 'info' : 'neutral'}>{isSelected ? 'Selected' : 'Select'}</Badge>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setNewMpsRole('none')}
                className={cx(
                  'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                  newMpsRole === 'none' ? 'border-danger bg-danger-tint/40' : 'border-line bg-surface hover:bg-sunken'
                )}
              >
                <div>
                  <div className="text-sm font-semibold text-ink">Revoke MPS access</div>
                  <div className="text-xs text-ink-muted mt-0.5">Remove MPS access rights for this user account.</div>
                </div>
                <Badge tone={newMpsRole === 'none' ? 'danger' : 'neutral'}>
                  {newMpsRole === 'none' ? 'Selected' : 'Revoke'}
                </Badge>
              </button>
            </div>
          </div>
        )}
      </Dialog>

      {mpsSuccessToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <Banner tone="ok">{mpsSuccessToast}</Banner>
        </div>
      )}
    </>
  );
}
