import { getChecklistRoleBadge, type ChecklistRole } from '../../lib/rbac';
import { cx } from '../../lib/cx';
import { Badge, Banner, Button, Card, Dialog } from '../../ui';
import { getRoleBadgeTone } from './superAdminRoleLabels';
import type { UserRow } from './types';

interface SuperAdminChecklistRoleModalProps {
  showChecklistModal: boolean;
  setShowChecklistModal: (v: boolean) => void;
  selectedUserForChecklist: UserRow | null;
  newChecklistRole: string;
  setNewChecklistRole: (v: string) => void;
  updatingChecklistUserId: number | null;
  checklistSuccessToast: string | null;
  handleAssignChecklistRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminChecklistRoleModal({
  showChecklistModal,
  setShowChecklistModal,
  selectedUserForChecklist,
  newChecklistRole,
  setNewChecklistRole,
  updatingChecklistUserId,
  checklistSuccessToast,
  handleAssignChecklistRole,
}: SuperAdminChecklistRoleModalProps) {
  const chkR = selectedUserForChecklist?.module_roles?.find((r) => r.module_code === 'checklist');
  const currentBadge = chkR && chkR.role_name !== 'none' ? getChecklistRoleBadge(chkR.role_name as ChecklistRole) : null;

  return (
    <>
      <Dialog
        open={Boolean(showChecklistModal && selectedUserForChecklist)}
        onClose={() => setShowChecklistModal(false)}
        title="Assign Checklist DWM role"
        size="md"
        footer={
          selectedUserForChecklist && (
            <>
              <Button variant="secondary" type="button" onClick={() => setShowChecklistModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="button"
                loading={updatingChecklistUserId === selectedUserForChecklist.id}
                onClick={() => handleAssignChecklistRole(selectedUserForChecklist, newChecklistRole)}
              >
                {updatingChecklistUserId === selectedUserForChecklist.id ? 'Saving...' : 'Confirm role assignment'}
              </Button>
            </>
          )
        }
      >
        {selectedUserForChecklist && (
          <div className="space-y-3">
            <Card className="bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">
                  {selectedUserForChecklist.full_name || selectedUserForChecklist.username}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  Emp ID: <span className="font-code text-ink">{selectedUserForChecklist.employee_id}</span> · Scope:{' '}
                  <span className="font-medium text-brand-ink">{selectedUserForChecklist.mini_factory || 'MF1'}</span> · Dept:{' '}
                  {selectedUserForChecklist.department || 'Production'}
                </div>
              </div>
              {currentBadge ? (
                <Badge tone={getRoleBadgeTone('checklist', chkR?.role_name || 'none')}>
                  Current: {currentBadge.label}
                </Badge>
              ) : (
                <Badge tone="neutral">Current: Unassigned</Badge>
              )}
            </Card>

            <Banner tone="info">
              Role-based restriction: Operators only see the station Fill Checklist view; Coordinators control Master Portal, Dashboard, and Admin.
            </Banner>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setNewChecklistRole('coordinator')}
                className={cx(
                  'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                  newChecklistRole === 'coordinator' ? 'border-brand bg-brand-tint/40' : 'border-line bg-surface hover:bg-sunken'
                )}
              >
                <div>
                  <div className="text-sm font-semibold text-ink">Coordinator (full access)</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Complete access to Master Portal, Plant Dashboard, Fill Checklist, and Coordinator Admin.
                  </div>
                </div>
                <Badge tone={newChecklistRole === 'coordinator' ? 'info' : 'neutral'}>
                  {newChecklistRole === 'coordinator' ? 'Selected' : 'Select'}
                </Badge>
              </button>

              <button
                type="button"
                onClick={() => setNewChecklistRole('operator')}
                className={cx(
                  'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                  newChecklistRole === 'operator' ? 'border-ok bg-ok-tint/40' : 'border-line bg-surface hover:bg-sunken'
                )}
              >
                <div>
                  <div className="text-sm font-semibold text-ink">Operator (fill checklist only)</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Restricted to the station checklist verification screen; dashboard and admin are hidden.
                  </div>
                </div>
                <Badge tone={newChecklistRole === 'operator' ? 'ok' : 'neutral'}>
                  {newChecklistRole === 'operator' ? 'Selected' : 'Select'}
                </Badge>
              </button>

              <button
                type="button"
                onClick={() => setNewChecklistRole('none')}
                className={cx(
                  'w-full text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors',
                  newChecklistRole === 'none' ? 'border-danger bg-danger-tint/40' : 'border-line bg-surface hover:bg-sunken'
                )}
              >
                <div>
                  <div className="text-sm font-semibold text-ink">Revoke Checklist access</div>
                  <div className="text-xs text-ink-muted mt-0.5">Remove Checklist module access for this user account.</div>
                </div>
                <Badge tone={newChecklistRole === 'none' ? 'danger' : 'neutral'}>
                  {newChecklistRole === 'none' ? 'Selected' : 'Revoke'}
                </Badge>
              </button>
            </div>
          </div>
        )}
      </Dialog>

      {checklistSuccessToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <Banner tone="ok">{checklistSuccessToast}</Banner>
        </div>
      )}
    </>
  );
}
