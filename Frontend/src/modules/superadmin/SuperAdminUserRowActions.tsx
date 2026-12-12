
import type { AuthUser } from '../../lib/auth';
import type { UserRow } from './types';

interface SuperAdminUserRowActionsProps {
  u: UserRow;
  currentUser: AuthUser | null;
  openUserDetailDrawer: (user: UserRow) => void;
  openMpsModal: (user: UserRow) => void;
  openChecklistModal: (user: UserRow) => void;
  openDailyMdModal: (user: UserRow) => void;
  openMiniFactoryModal: (user: UserRow) => void;
  openRoleModal: (user: UserRow, defaultModule?: string) => void;
  openEditModal: (user: UserRow) => void;
  handleResetTempPassword: (user: UserRow) => void;
  openStatusConfirmModal: (user: UserRow) => void;
  handleDeleteUser: (user: UserRow) => void;
}

export function SuperAdminUserRowActions({
  u,
  currentUser,
  openUserDetailDrawer,
  openMpsModal,
  openChecklistModal,
  openDailyMdModal,
  openMiniFactoryModal,
  openRoleModal,
  openEditModal,
  handleResetTempPassword,
  openStatusConfirmModal,
  handleDeleteUser,
}: SuperAdminUserRowActionsProps) {
  return (
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                                {/* Detail Drawer */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openUserDetailDrawer(u);
                                  }}
                                  title="View User Details & Access Information"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    color: '#cbd5e1',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>visibility</span>
                                </button>

                                {/* Assign MPS Role */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMpsModal(u);
                                  }}
                                  title="Assign MPS Role (Demand / Supply / Production / Management)"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(245, 158, 11, 0.12)',
                                    border: '1px solid rgba(245, 158, 11, 0.3)',
                                    color: '#fbbf24',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>inventory_2</span>
                                </button>

                                {/* Assign Checklist Role */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openChecklistModal(u);
                                  }}
                                  title="Assign Checklist Role (Coordinator / Operator)"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(168, 85, 247, 0.12)',
                                    border: '1px solid rgba(168, 85, 247, 0.3)',
                                    color: '#c084fc',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>fact_check</span>
                                </button>

                                {/* Assign Daily MD Report Role */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openDailyMdModal(u);
                                  }}
                                  title="Assign Daily MD Report Role (Viewer / MF Manager / Demand Planner / Coordinator)"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(16, 185, 129, 0.12)',
                                    border: '1px solid rgba(16, 185, 129, 0.3)',
                                    color: '#34d399',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>analytics</span>
                                </button>

                                {/* Change Mini-Factory */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMiniFactoryModal(u);
                                  }}
                                  title="Change User's Mini-Factory Scope"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(56, 189, 248, 0.1)',
                                    border: '1px solid rgba(56, 189, 248, 0.25)',
                                    color: '#38bdf8',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>factory</span>
                                </button>

                                {/* Module Role Scoping */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openRoleModal(u);
                                  }}
                                  title="Change Module Role"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(168, 85, 247, 0.1)',
                                    border: '1px solid rgba(168, 85, 247, 0.25)',
                                    color: '#c084fc',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>badge</span>
                                </button>

                                {/* Edit User Profile */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditModal(u);
                                  }}
                                  title="Edit User Profile"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(59, 130, 246, 0.1)',
                                    border: '1px solid rgba(59, 130, 246, 0.25)',
                                    color: '#60a5fa',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>edit</span>
                                </button>

                                {/* Temp Password Reset */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetTempPassword(u);
                                  }}
                                  title="Reset Temporary Password & Revoke Sessions"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(251, 191, 36, 0.1)',
                                    border: '1px solid rgba(251, 191, 36, 0.25)',
                                    color: '#fbbf24',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>key</span>
                                </button>

                                {/* Toggle Disable / Enable */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openStatusConfirmModal(u);
                                  }}
                                  disabled={u.id === currentUser?.id}
                                  title={u.is_active_employee ? "Disable User & Revoke Sessions" : "Re-enable User Account"}
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: u.is_active_employee ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                    border: u.is_active_employee ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)',
                                    color: u.is_active_employee ? '#f87171' : '#34d399',
                                    cursor: u.id === currentUser?.id ? 'not-allowed' : 'pointer',
                                    opacity: u.id === currentUser?.id ? 0.3 : 1,
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                                    {u.is_active_employee ? 'block' : 'check_circle'}
                                  </span>
                                </button>

                                {/* Delete User */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteUser(u);
                                  }}
                                  disabled={u.id === currentUser?.id}
                                  title="Permanently Delete User"
                                  style={{
                                    padding: '0.35rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(239, 68, 68, 0.15)',
                                    border: '1px solid rgba(239, 68, 68, 0.3)',
                                    color: '#f87171',
                                    cursor: u.id === currentUser?.id ? 'not-allowed' : 'pointer',
                                    opacity: u.id === currentUser?.id ? 0.3 : 1,
                                  }}
                                >
                                  <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>delete</span>
                                </button>
                              </div>
                            </td>
  );
}
