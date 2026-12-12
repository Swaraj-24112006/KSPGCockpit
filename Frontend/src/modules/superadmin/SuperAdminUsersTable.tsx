
import type React from 'react';
import type { AuthUser } from '../../lib/auth';
import { SuperAdminUsersRow } from './SuperAdminUsersRow';
import type { UserRow } from './types';

interface SuperAdminUsersTableProps {
  currentUser: AuthUser | null;
  users: UserRow[];
  loadingUsers: boolean;
  totalUsersCount: number;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  pageSize: number;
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

export function SuperAdminUsersTable(props: SuperAdminUsersTableProps) {
  const { users, loadingUsers, totalUsersCount, page, setPage, pageSize, ...rowProps } = props;
  return (
            <div
              style={{
                backgroundColor: '#11192e',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
              }}
            >
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#0d1527',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                        color: '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        fontSize: '0.72rem',
                      }}
                    >
                      <th style={{ padding: '0.9rem 1rem' }}>User / Identity</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Emp ID</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Department</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Mini-Factory</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Primary Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Kaizen Scope</th>
                      <th style={{ padding: '0.9rem 1rem' }}>MPS Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Checklist Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Safety Desk</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Red Flag Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Status</th>
                      <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={12} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                          Loading user directory...
                        </td>
                      </tr>
                    ) : users.length === 0 ? (
                      <tr>
                        <td colSpan={12} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                          No users matched the current search and filter criteria.
                        </td>
                      </tr>
                    ) : (
                      users.map((u) => (
                        <SuperAdminUsersRow
                          key={u.id}
                          u={u}
                          currentUser={rowProps.currentUser}
                          openUserDetailDrawer={rowProps.openUserDetailDrawer}
                          openMpsModal={rowProps.openMpsModal}
                          openChecklistModal={rowProps.openChecklistModal}
                          openDailyMdModal={rowProps.openDailyMdModal}
                          openMiniFactoryModal={rowProps.openMiniFactoryModal}
                          openRoleModal={rowProps.openRoleModal}
                          openEditModal={rowProps.openEditModal}
                          handleResetTempPassword={rowProps.handleResetTempPassword}
                          openStatusConfirmModal={rowProps.openStatusConfirmModal}
                          handleDeleteUser={rowProps.handleDeleteUser}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Server-side Pagination Footer */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.9rem 1.25rem',
                  backgroundColor: '#0d1527',
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  fontSize: '0.8rem',
                  color: '#94a3b8',
                }}
              >
                <div>
                  Showing {users.length} of {totalUsersCount} registered platform users
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: page <= 1 ? '#475569' : '#ffffff',
                      cursor: page <= 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>Page {page}</span>
                  <button
                    disabled={page * pageSize >= totalUsersCount}
                    onClick={() => setPage((p) => p + 1)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: page * pageSize >= totalUsersCount ? '#475569' : '#ffffff',
                      cursor: page * pageSize >= totalUsersCount ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
  );
}
