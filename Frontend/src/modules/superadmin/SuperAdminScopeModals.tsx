import type React from 'react';
import { getModuleFriendlyName } from '../../lib/rbac';
import { Banner, Button, Card, Dialog, Field, Select } from '../../ui';
import { SuperAdminDailyMdScopeFields } from './SuperAdminDailyMdScopeFields';
import { SuperAdminFiveSScopeFields } from './SuperAdminFiveSScopeFields';
import { getRoleDisplayName, getModuleRoleForUser } from './superAdminRoleLabels';
import type { RbacMetadata, UserRow } from './types';

interface ModuleAssignFormState {
  module_code: string;
  role_name: string;
  mini_factory: string;
  shift: string;
}

interface SuperAdminScopeModalsProps {
  showMiniFactoryModal: boolean;
  setShowMiniFactoryModal: (v: boolean) => void;
  selectedUserForMiniFactory: UserRow | null;
  newMiniFactoryScope: string;
  setNewMiniFactoryScope: (v: string) => void;
  savingMiniFactory: boolean;
  handleMiniFactoryChange: (e: React.FormEvent) => void;
  showRoleModal: boolean;
  setShowRoleModal: (v: boolean) => void;
  selectedUser: UserRow | null;
  rbacMetadata: RbacMetadata | null;
  savingRoleAssign: boolean;
  moduleAssignForm: ModuleAssignFormState;
  setModuleAssignForm: React.Dispatch<React.SetStateAction<ModuleAssignFormState>>;
  getAllowedRolesForModule: (moduleCode: string) => string[];
  availableModules: string[];
  handleAssignModuleRole: (e: React.FormEvent) => void;
  showStatusConfirmModal: boolean;
  setShowStatusConfirmModal: (v: boolean) => void;
  userToToggleStatus: UserRow | null;
  setUserToToggleStatus: (u: UserRow | null) => void;
  statusActionLoading: boolean;
  confirmToggleStatus: () => void;
}

export function SuperAdminScopeModals({
  showMiniFactoryModal,
  setShowMiniFactoryModal,
  selectedUserForMiniFactory,
  newMiniFactoryScope,
  setNewMiniFactoryScope,
  savingMiniFactory,
  handleMiniFactoryChange,
  showRoleModal,
  setShowRoleModal,
  selectedUser,
  rbacMetadata,
  savingRoleAssign,
  moduleAssignForm,
  setModuleAssignForm,
  getAllowedRolesForModule,
  availableModules,
  handleAssignModuleRole,
  showStatusConfirmModal,
  setShowStatusConfirmModal,
  userToToggleStatus,
  setUserToToggleStatus,
  statusActionLoading,
  confirmToggleStatus,
}: SuperAdminScopeModalsProps) {
  const closeStatusModal = () => {
    setShowStatusConfirmModal(false);
    setUserToToggleStatus(null);
  };

  return (
    <>
      <Dialog
        open={Boolean(showMiniFactoryModal && selectedUserForMiniFactory)}
        onClose={() => setShowMiniFactoryModal(false)}
        title="Change mini-factory scope"
        size="sm"
      >
        {selectedUserForMiniFactory && (
          <form onSubmit={handleMiniFactoryChange} className="space-y-4">
            <Card className="bg-sunken/50">
              <div className="text-sm font-semibold text-ink">
                {selectedUserForMiniFactory.full_name || selectedUserForMiniFactory.username}
              </div>
              <div className="text-xs text-ink-muted mt-0.5">
                Employee ID: <span className="font-code text-ink">{selectedUserForMiniFactory.employee_id}</span> · Current scope:{' '}
                <span className="font-medium text-brand-ink">{selectedUserForMiniFactory.mini_factory || 'Not set'}</span>
              </div>
            </Card>

            <Field label="Select new working scope" required>
              <Select
                value={newMiniFactoryScope}
                onChange={(e) => setNewMiniFactoryScope(e.target.value)}
              >
                <option value="">Not set / None</option>
                <option value="MF1">Mini-Factory 1 (MF1)</option>
                <option value="MF2">Mini-Factory 2 (MF2)</option>
                <option value="MF3">Mini-Factory 3 (MF3)</option>
                <option value="Central">Plant Central / Shared</option>
                <option value="ALL">ALL (Global scope across all mini-factories)</option>
              </Select>
            </Field>

            <Banner tone="info">
              The new mini-factory scope takes effect immediately for future authorization checks and is recorded in the audit log.
            </Banner>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <Button variant="secondary" type="button" onClick={() => setShowMiniFactoryModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={savingMiniFactory}>
                {savingMiniFactory ? 'Saving...' : 'Save new scope'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={Boolean(showRoleModal && selectedUser)}
        onClose={() => setShowRoleModal(false)}
        title="Assign or revoke module role"
        size="md"
      >
        {selectedUser && (
          <form onSubmit={handleAssignModuleRole} className="space-y-4">
            <Card className="bg-sunken/50">
              <div className="text-sm font-semibold text-ink">
                {selectedUser.full_name || selectedUser.username}
              </div>
              <div className="text-xs text-ink-muted mt-0.5">
                Employee ID: <span className="font-code text-ink">{selectedUser.employee_id}</span> · Primary role:{' '}
                <span className="font-medium text-ink">{selectedUser.role_name || 'Not set'}</span>
              </div>
            </Card>

            <Field label="Select module" required>
              <Select
                value={moduleAssignForm.module_code}
                onChange={(e) => {
                  const mod = e.target.value;
                  const allowed = getAllowedRolesForModule(mod);
                  const existing = getModuleRoleForUser(selectedUser, mod);
                  const defaultRole =
                    existing && allowed.includes(existing)
                      ? existing
                      : allowed.find((r) => r !== 'none') || 'none';
                  setModuleAssignForm({
                    ...moduleAssignForm,
                    module_code: mod,
                    role_name: defaultRole,
                  });
                }}
              >
                {availableModules.map((mod) => (
                  <option key={mod} value={mod}>
                    {getModuleFriendlyName(mod)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Select role for module" required>
              <Select
                value={moduleAssignForm.role_name}
                onChange={(e) => setModuleAssignForm({ ...moduleAssignForm, role_name: e.target.value })}
              >
                {getAllowedRolesForModule(moduleAssignForm.module_code).map((r) => (
                  <option key={r} value={r}>
                    {getRoleDisplayName(moduleAssignForm.module_code, r)}
                  </option>
                ))}
              </Select>
            </Field>

            {moduleAssignForm.module_code === 'daily_md' ? (
              <SuperAdminDailyMdScopeFields
                role={moduleAssignForm.role_name}
                mfValue={moduleAssignForm.mini_factory}
                shiftValue={moduleAssignForm.shift}
                onChangeMf={(nextMf) => setModuleAssignForm({ ...moduleAssignForm, mini_factory: nextMf })}
                onChangeShift={(nextShift) => setModuleAssignForm({ ...moduleAssignForm, shift: nextShift })}
              />
            ) : moduleAssignForm.module_code === 'fives' ? (
              <SuperAdminFiveSScopeFields
                role={moduleAssignForm.role_name}
                mfValue={moduleAssignForm.mini_factory}
                shiftValue={moduleAssignForm.shift}
                onChangeMf={(nextMf) => setModuleAssignForm({ ...moduleAssignForm, mini_factory: nextMf })}
                onChangeShift={(nextShift) => setModuleAssignForm({ ...moduleAssignForm, shift: nextShift })}
              />
            ) : (
              <Field label="Mini-factory authorization scope">
                <Select
                  value={moduleAssignForm.mini_factory}
                  onChange={(e) => setModuleAssignForm({ ...moduleAssignForm, mini_factory: e.target.value })}
                >
                  {(rbacMetadata?.mini_factories || (rbacMetadata as any)?.miniFactories || ['MF1', 'MF2', 'MF3', 'M/C', 'Central', 'ALL']).map((mf: string) => (
                    <option key={mf} value={mf}>
                      {mf}
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            <Banner tone="info">
              Selecting &ldquo;No access (revoke role)&rdquo; revokes permissions for this module immediately.
            </Banner>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <Button variant="secondary" type="button" onClick={() => setShowRoleModal(false)}>
                Cancel
              </Button>
              <Button
                variant={moduleAssignForm.role_name === 'none' ? 'danger' : 'primary'}
                type="submit"
                loading={savingRoleAssign}
              >
                {savingRoleAssign
                  ? 'Saving...'
                  : moduleAssignForm.role_name === 'none'
                    ? 'Revoke module access'
                    : 'Apply role change'}
              </Button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog
        open={Boolean(showStatusConfirmModal && userToToggleStatus)}
        onClose={closeStatusModal}
        title={userToToggleStatus?.is_active_employee ? 'Disable user account' : 'Re-enable user account'}
        size="sm"
        footer={
          userToToggleStatus && (
            <>
              <Button variant="secondary" type="button" onClick={closeStatusModal}>
                Cancel
              </Button>
              <Button
                variant={userToToggleStatus.is_active_employee ? 'danger' : 'primary'}
                type="button"
                loading={statusActionLoading}
                onClick={confirmToggleStatus}
              >
                {statusActionLoading
                  ? 'Processing...'
                  : userToToggleStatus.is_active_employee
                    ? 'Confirm disable account'
                    : 'Confirm enable account'}
              </Button>
            </>
          )
        }
      >
        {userToToggleStatus && (
          <div className="space-y-3">
            <div className="text-xs text-ink-muted">
              Account: <span className="font-medium text-ink">{userToToggleStatus.username}</span>{' '}
              (<span className="font-code">{userToToggleStatus.employee_id}</span>)
            </div>

            {userToToggleStatus.is_active_employee ? (
              <Banner tone="danger" title="Immediate security actions">
                <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
                  <li>Account is marked inactive (<code className="font-code">is_active = false</code>).</li>
                  <li>All active Redis sessions and JWT tokens terminate immediately.</li>
                  <li>User cannot sign in until re-enabled; historical records remain preserved.</li>
                </ul>
              </Banner>
            ) : (
              <Banner tone="ok" title="Account reactivation">
                <ul className="list-disc pl-4 space-y-0.5 text-xs mt-1">
                  <li>Account status will be restored to Active.</li>
                  <li>User can sign in and access their assigned modules.</li>
                </ul>
              </Banner>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
