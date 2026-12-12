
import type React from 'react';
import { getModuleFriendlyName } from '../../lib/rbac';
import { getRoleDisplayName, getModuleRoleForUser } from './superAdminRoleLabels';
import type { RbacMetadata, UserRow } from './types';

interface ModuleAssignFormState {
  module_code: string;
  role_name: string;
  mini_factory: string;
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
  return (
    <>
      {showMiniFactoryModal && selectedUserForMiniFactory && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#11192e', borderRadius: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%', maxWidth: '480px', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className="material-symbols-outlined" style={{ color: '#38bdf8', fontSize: '24px' }}>factory</span>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>Change Mini-Factory</h3>
              </div>
              <button onClick={() => setShowMiniFactoryModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}>✕</button>
            </div>

            <div style={{ backgroundColor: '#0d1527', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem' }}>{selectedUserForMiniFactory.full_name || selectedUserForMiniFactory.username}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                Employee ID: <strong style={{ color: '#cbd5e1' }}>{selectedUserForMiniFactory.employee_id}</strong> • Current Scope: <strong style={{ color: '#38bdf8' }}>{selectedUserForMiniFactory.mini_factory || 'Not set'}</strong>
              </div>
            </div>

            <form onSubmit={handleMiniFactoryChange}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Select New Working Scope *</label>
                <select
                  value={newMiniFactoryScope}
                  onChange={(e) => setNewMiniFactoryScope(e.target.value)}
                  style={{ width: '100%', padding: '0.7rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(56, 189, 248, 0.4)', color: '#ffffff', outline: 'none', fontSize: '0.88rem' }}
                >
                  <option value="">🚫 Not set / None</option>
                  <option value="MF1">🏭 Mini-Factory 1 (MF1)</option>
                  <option value="MF2">🏭 Mini-Factory 2 (MF2)</option>
                  <option value="MF3">🏭 Mini-Factory 3 (MF3)</option>
                  <option value="Central">🏢 Plant Central / Shared</option>
                  <option value="ALL">🌐 ALL (Global Scope across all Mini-Factories)</option>
                </select>
              </div>

              <div style={{ padding: '0.75rem', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '0.5rem', fontSize: '0.75rem', color: '#7dd3fc', marginBottom: '1.5rem' }}>
                ℹ️ The new Mini-Factory scope becomes effective immediately for all future authorization checks and is recorded in the immutable audit log.
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowMiniFactoryModal(false)}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '0.5rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMiniFactory}
                  style={{ padding: '0.6rem 1.5rem', borderRadius: '0.5rem', background: '#0284c7', border: 'none', color: '#ffffff', fontWeight: 700, cursor: savingMiniFactory ? 'not-allowed' : 'pointer', opacity: savingMiniFactory ? 0.65 : 1 }}
                >
                  {savingMiniFactory ? 'Saving...' : 'Save New Scope'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal 4: Change User's Module Role (Workflow 9) ──────────────────── */}
      {showRoleModal && selectedUser && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#11192e', borderRadius: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%', maxWidth: '520px', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span className="material-symbols-outlined" style={{ color: '#c084fc', fontSize: '24px' }}>badge</span>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>Assign / Revoke Module Role</h3>
              </div>
              <button onClick={() => setShowRoleModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}>✕</button>
            </div>

            <div style={{ backgroundColor: '#0d1527', borderRadius: '0.75rem', padding: '0.85rem 1rem', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.9rem' }}>{selectedUser.full_name || selectedUser.username}</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                Employee ID: <strong style={{ color: '#cbd5e1' }}>{selectedUser.employee_id}</strong> • Primary Role: <strong style={{ color: '#c084fc' }}>{selectedUser.role_name || 'Not set'}</strong>
              </div>
            </div>

            <form onSubmit={handleAssignModuleRole}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Select Module *</label>
                <select
                  value={moduleAssignForm.module_code}
                  onChange={(e) => {
                    const mod = e.target.value;
                    const allowed = getAllowedRolesForModule(mod);
                    const existing = getModuleRoleForUser(selectedUser, mod);
                    const defaultRole = (existing && allowed.includes(existing))
                      ? existing
                      : (allowed.find((r) => r !== 'none') || 'none');
                    setModuleAssignForm({
                      ...moduleAssignForm,
                      module_code: mod,
                      role_name: defaultRole,
                    });
                  }}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none' }}
                >
                  {availableModules.map((mod) => (
                    <option key={mod} value={mod}>
                      {getModuleFriendlyName(mod)}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Select Role for Module *</label>
                <select
                  value={moduleAssignForm.role_name}
                  onChange={(e) => setModuleAssignForm({ ...moduleAssignForm, role_name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(168, 85, 247, 0.4)', color: '#ffffff', outline: 'none' }}
                >
                  {getAllowedRolesForModule(moduleAssignForm.module_code).map((r) => (
                    <option key={r} value={r}>
                      {getRoleDisplayName(moduleAssignForm.module_code, r)}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Mini-Factory Authorization Scope</label>
                <select
                  value={moduleAssignForm.mini_factory}
                  onChange={(e) => setModuleAssignForm({ ...moduleAssignForm, mini_factory: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none' }}
                >
                  {(rbacMetadata?.mini_factories || (rbacMetadata as any)?.miniFactories || ['MF1', 'MF2', 'MF3', 'Central', 'ALL']).map((mf: string) => (
                    <option key={mf} value={mf}>
                      {mf}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ padding: '0.75rem', background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.25)', borderRadius: '0.5rem', fontSize: '0.75rem', color: '#e9d5ff', marginBottom: '1.5rem' }}>
                ℹ️ Selecting &ldquo;No Access (Revoke Role)&rdquo; will revoke the user&apos;s permissions for this module immediately.
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowRoleModal(false)}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '0.5rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoleAssign}
                  style={{
                    padding: '0.6rem 1.5rem',
                    borderRadius: '0.5rem',
                    background: moduleAssignForm.role_name === 'none' ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' : '#9333ea',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: savingRoleAssign ? 'not-allowed' : 'pointer',
                    opacity: savingRoleAssign ? 0.65 : 1,
                  }}
                >
                  {savingRoleAssign
                    ? 'Saving...'
                    : moduleAssignForm.role_name === 'none'
                      ? 'Revoke Module Access'
                      : 'Apply Role Change'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}{/* ── Modal 5: Disable / Enable User Confirmation (Workflow 10) ─────────── */}
      {showStatusConfirmModal && userToToggleStatus && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#11192e', borderRadius: '1.25rem', border: userToToggleStatus.is_active_employee ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)', width: '100%', maxWidth: '480px', padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: userToToggleStatus.is_active_employee ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: userToToggleStatus.is_active_employee ? '#f87171' : '#34d399',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '24px' }}>
                  {userToToggleStatus.is_active_employee ? 'person_off' : 'person_check'}
                </span>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                  {userToToggleStatus.is_active_employee ? 'Disable User Account' : 'Re-enable User Account'}
                </h3>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  {userToToggleStatus.username} ({userToToggleStatus.employee_id})
                </div>
              </div>
            </div>

            {userToToggleStatus.is_active_employee ? (
              <div style={{ padding: '0.9rem 1rem', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '0.75rem', fontSize: '0.8rem', color: '#fca5a5', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                <strong style={{ display: 'block', color: '#f87171', marginBottom: '0.35rem' }}>⚠️ Immediate Security Actions:</strong>
                • Account is set to <strong>Inactive (is_active = false)</strong>.<br />
                • All active <strong>Redis sessions and JWT tokens will be terminated immediately</strong>.<br />
                • User will be <strong>blocked from future logins</strong>.<br />
                • Historical Kaizen submissions, reviews, and audit logs are <strong>fully preserved</strong>.
              </div>
            ) : (
              <div style={{ padding: '0.9rem 1rem', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '0.75rem', fontSize: '0.8rem', color: '#a7f3d0', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                <strong style={{ display: 'block', color: '#34d399', marginBottom: '0.35rem' }}>✅ Account Reactivation:</strong>
                • Account status will be restored to <strong>Active</strong>.<br />
                • User will be permitted to authenticate and access their assigned modules.
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  setShowStatusConfirmModal(false);
                  setUserToToggleStatus(null);
                }}
                style={{ padding: '0.6rem 1.25rem', borderRadius: '0.5rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusActionLoading}
                onClick={confirmToggleStatus}
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: '0.5rem',
                  background: userToToggleStatus.is_active_employee ? '#dc2626' : '#059669',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: statusActionLoading ? 'not-allowed' : 'pointer',
                  opacity: statusActionLoading ? 0.6 : 1,
                }}
              >
                {statusActionLoading
                  ? 'Processing...'
                  : userToToggleStatus.is_active_employee
                    ? 'Confirm Disable Account'
                    : 'Confirm Enable Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
