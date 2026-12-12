
import type { AuthUser } from '../../lib/auth';
import {
  getMpsRoleBadge,
  type MpsRole,
  getChecklistRoleBadge,
  getUserChecklistRole,
  getSafetyDeskRoleBadge,
  getRedFlagRoleBadge,
  getModuleFriendlyName,
} from '../../lib/rbac';
import type { UserRow } from './types';

interface SuperAdminUserDetailDrawerProps {
  currentUser: AuthUser | null;
  showDetailDrawer: boolean;
  setShowDetailDrawer: (v: boolean) => void;
  selectedUser: UserRow | null;
  loadingUserDetail: boolean;
  openEditModal: (user: UserRow) => void;
  openMiniFactoryModal: (user: UserRow) => void;
  openMpsModal: (user: UserRow) => void;
  openChecklistModal: (user: UserRow) => void;
  openDailyMdModal: (user: UserRow) => void;
  openRoleModal: (user: UserRow, defaultModule?: string) => void;
  handleResetTempPassword: (user: UserRow) => void;
  openStatusConfirmModal: (user: UserRow) => void;
  handleDeleteUser: (user: UserRow) => void;
}

export function SuperAdminUserDetailDrawer({
  currentUser,
  showDetailDrawer,
  setShowDetailDrawer,
  selectedUser,
  loadingUserDetail,
  openEditModal,
  openMiniFactoryModal,
  openMpsModal,
  openChecklistModal,
  openDailyMdModal,
  openRoleModal,
  handleResetTempPassword,
  openStatusConfirmModal,
  handleDeleteUser,
}: SuperAdminUserDetailDrawerProps) {
  return (
    <>
      {showDetailDrawer && selectedUser && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(10, 15, 29, 0.75)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ background: '#11192e', width: '100%', maxWidth: '480px', height: '100%', borderLeft: '1px solid rgba(255,255,255,0.1)', padding: '2rem', overflowY: 'auto', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>User Access Profile</h3>
                {loadingUserDetail && (
                  <span style={{ fontSize: '0.72rem', color: '#38bdf8', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: '14px' }}>sync</span>
                    Syncing...
                  </span>
                )}
              </div>
              <button onClick={() => setShowDetailDrawer(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}>✕</button>
            </div>

            <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: selectedUser.is_superadmin ? '#ef4444' : '#3b82f6',
                  color: '#ffffff',
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem auto',
                }}
              >
                {selectedUser.first_name ? selectedUser.first_name[0].toUpperCase() : selectedUser.username[0].toUpperCase()}
              </div>
              <h4 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#ffffff' }}>{selectedUser.full_name || selectedUser.username}</h4>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>@{selectedUser.username} • {selectedUser.employee_id}</p>
            </div>

            <div style={{ backgroundColor: '#0d1527', borderRadius: '0.75rem', padding: '1rem', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Profile Overview
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem' }}>
                <div><span style={{ color: '#64748b' }}>Email:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.email || '—'}</div></div>
                <div><span style={{ color: '#64748b' }}>Phone:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.phone || '—'}</div></div>
                <div><span style={{ color: '#64748b' }}>Mini-Factory:</span> <div style={{ color: '#38bdf8', fontWeight: 700 }}>{selectedUser.mini_factory || 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Primary Role:</span> <div style={{ color: '#f8fafc', fontWeight: 600 }}>{selectedUser.role_name && selectedUser.role_name.toLowerCase() !== 'none' ? selectedUser.role_name : 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Department:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.department || 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Designation:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.designation || 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Plant:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.plant || 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Area:</span> <div style={{ color: '#f8fafc' }}>{selectedUser.area || 'Not set'}</div></div>
                <div><span style={{ color: '#64748b' }}>Password Status:</span> <div style={{ color: selectedUser.must_change_password ? '#fbbf24' : '#34d399', fontWeight: 700 }}>{selectedUser.must_change_password ? 'Temp Password Active' : 'Permanent Verified'}</div></div>
                <div><span style={{ color: '#64748b' }}>Account Status:</span> <div style={{ color: selectedUser.is_active_employee ? '#34d399' : '#f87171', fontWeight: 700 }}>{selectedUser.is_active_employee ? 'Active' : 'Disabled'}</div></div>
                <div><span style={{ color: '#64748b' }}>Last Login:</span> <div style={{ color: '#cbd5e1' }}>{selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : 'Never'}</div></div>
                <div><span style={{ color: '#64748b' }}>Last Activity:</span> <div style={{ color: '#cbd5e1' }}>{selectedUser.last_activity || (selectedUser as any).lastActivity ? new Date(selectedUser.last_activity || (selectedUser as any).lastActivity).toLocaleString() : 'Never'}</div></div>
              </div>
            </div>

            <div style={{ backgroundColor: '#0d1527', borderRadius: '0.75rem', padding: '1rem', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Module Role Assignments
              </div>
              {selectedUser.module_roles && selectedUser.module_roles.length > 0 ? (
                selectedUser.module_roles.map((mr) => {
                  const isRevoked = !mr.role_name || mr.role_name.toLowerCase() === 'none';
                  return (
                    <div key={mr.module_code} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem' }}>
                      <div>
                        <div style={{ fontWeight: 700, color: '#ffffff' }}>{mr.module_display || getModuleFriendlyName(mr.module_code)}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Scope: {mr.mini_factory || '—'}</div>
                      </div>
                      <span
                        style={{
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          background: isRevoked ? 'rgba(239, 68, 68, 0.12)' : 'rgba(59, 130, 246, 0.15)',
                          color: isRevoked ? '#f87171' : '#60a5fa',
                          border: isRevoked ? '1px solid rgba(239, 68, 68, 0.25)' : 'none',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                        }}
                      >
                        {isRevoked ? '🚫 NO ACCESS' : (mr.role_display || mr.role_name.toUpperCase())}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>No module roles assigned (Not set)</div>
              )}
            </div>{/* Quick Actions Grid inside Drawer */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginBottom: '1rem' }}>
              {/* Change Mini-Factory */}
              <button
                onClick={() => openMiniFactoryModal(selectedUser)}
                style={{
                  padding: '0.6rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  color: '#38bdf8',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>factory</span>
                Change MF Scope
              </button>

              {/* Change Module Role */}
              <button
                onClick={() => openRoleModal(selectedUser)}
                style={{
                  padding: '0.6rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(168, 85, 247, 0.12)',
                  border: '1px solid rgba(168, 85, 247, 0.3)',
                  color: '#c084fc',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>badge</span>
                Change Role
              </button>

              {/* Edit Profile */}
              <button
                onClick={() => openEditModal(selectedUser)}
                style={{
                  padding: '0.6rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(59, 130, 246, 0.12)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  color: '#60a5fa',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>edit</span>
                Edit Profile
              </button>

              {/* Reset Password */}
              <button
                onClick={() => handleResetTempPassword(selectedUser)}
                style={{
                  padding: '0.6rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(251, 191, 36, 0.12)',
                  border: '1px solid rgba(251, 191, 36, 0.3)',
                  color: '#fbbf24',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>key</span>
                Reset Password
              </button>

              {/* Assign MPS Role */}
              <button
                onClick={() => {
                  setShowDetailDrawer(false);
                  openMpsModal(selectedUser);
                }}
                style={{
                  gridColumn: 'span 2',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(245, 158, 11, 0.12)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: '#fbbf24',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>inventory_2</span>
                Assign MPS Supply Chain Role
              </button>

              {/* Assign Checklist Role */}
              <button
                onClick={() => {
                  setShowDetailDrawer(false);
                  openChecklistModal(selectedUser);
                }}
                style={{
                  gridColumn: 'span 2',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(168, 85, 247, 0.12)',
                  border: '1px solid rgba(168, 85, 247, 0.3)',
                  color: '#c084fc',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>fact_check</span>
                Assign Checklist DWM Role
              </button>

              {/* Assign Daily MD Report Role */}
              <button
                onClick={() => {
                  setShowDetailDrawer(false);
                  openDailyMdModal(selectedUser);
                }}
                style={{
                  gridColumn: 'span 2',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#34d399',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  cursor: 'pointer',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>analytics</span>
                Assign Daily MD Report Role
              </button>
            </div>

            {/* Disable / Enable Action */}
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                onClick={() => openStatusConfirmModal(selectedUser)}
                disabled={selectedUser.id === currentUser?.id}
                style={{
                  flex: 1,
                  padding: '0.65rem',
                  borderRadius: '0.5rem',
                  background: selectedUser.is_active_employee ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  border: selectedUser.is_active_employee ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
                  color: selectedUser.is_active_employee ? '#f87171' : '#34d399',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  cursor: selectedUser.id === currentUser?.id ? 'not-allowed' : 'pointer',
                  opacity: selectedUser.id === currentUser?.id ? 0.3 : 1,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                  {selectedUser.is_active_employee ? 'block' : 'check_circle'}
                </span>
                {selectedUser.is_active_employee ? 'Disable Account' : 'Enable Account'}
              </button>

              <button
                onClick={() => handleDeleteUser(selectedUser)}
                disabled={selectedUser.id === currentUser?.id}
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '0.5rem',
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#f87171',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.35rem',
                  cursor: selectedUser.id === currentUser?.id ? 'not-allowed' : 'pointer',
                  opacity: selectedUser.id === currentUser?.id ? 0.3 : 1,
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
