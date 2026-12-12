
import type React from 'react';
import {
  getMpsRoleBadge,
  MPS_ROLE_DEFINITIONS,
  type MpsRole,
} from '../../lib/rbac';
import { SuperAdminMpsOverview } from './SuperAdminMpsOverview';
import type { UserRow } from './types';

interface SuperAdminMpsTabProps {
  modRolesSummary: Record<string, Record<string, number>>;
  onNavigateToMps?: () => void;
  mpsUsers: UserRow[];
  loadingMpsUsers: boolean;
  mpsUsersError: string | null;
  totalMpsUsersCount: number;
  mpsPage: number;
  setMpsPage: React.Dispatch<React.SetStateAction<number>>;
  mpsPageSize: number;
  mpsSearchQuery: string;
  setMpsSearchQuery: (v: string) => void;
  filterMpsRole: string;
  setFilterMpsRole: (v: string) => void;
  updatingMpsUserId: number | null;
  fetchMpsUsers: () => void;
  openMpsModal: (user: UserRow) => void;
  handleAssignMpsRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminMpsTab({
  modRolesSummary,
  onNavigateToMps,
  mpsUsers,
  loadingMpsUsers,
  mpsUsersError,
  totalMpsUsersCount,
  mpsPage,
  setMpsPage,
  mpsPageSize,
  mpsSearchQuery,
  setMpsSearchQuery,
  filterMpsRole,
  setFilterMpsRole,
  updatingMpsUserId,
  fetchMpsUsers,
  openMpsModal,
  handleAssignMpsRole,
}: SuperAdminMpsTabProps) {
  return (
    <div>
      <SuperAdminMpsOverview modRolesSummary={modRolesSummary} onNavigateToMps={onNavigateToMps} />
            {/* Error Banner with Retry */}
            {mpsUsersError && (
              <div
                style={{
                  padding: '0.85rem 1.25rem',
                  borderRadius: '0.75rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>error</span>
                  <span>{mpsUsersError}</span>
                </div>
                <button
                  onClick={() => fetchMpsUsers()}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    background: '#ef4444',
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {/* Filter and Action Bar */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
                backgroundColor: '#11192e',
                padding: '1rem 1.25rem',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                {/* Search Bar */}
                <div style={{ position: 'relative', minWidth: '260px' }}>
                  <span
                    className="material-symbols-outlined"
                    style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontSize: '18px' }}
                  >
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search user, employee ID, department..."
                    value={mpsSearchQuery}
                    onChange={(e) => setMpsSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.8rem 0.55rem 2.2rem',
                      borderRadius: '0.5rem',
                      background: '#0a0f1d',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontSize: '0.82rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                {/* MPS Role Filter */}
                <select
                  value={filterMpsRole}
                  onChange={(e) => setFilterMpsRole(e.target.value)}
                  style={{
                    padding: '0.55rem 0.8rem',
                    borderRadius: '0.5rem',
                    background: '#0a0f1d',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="ALL">📦 All Users</option>
                  <option value="demand_planner">📈 Demand Planners</option>
                  <option value="supply_planner">🚚 Supply / Buyers</option>
                  <option value="production">🏭 Production & Shop Floor</option>
                  <option value="management">🛡️ Plant Management</option>
                  <option value="none">🚫 No Access (Unassigned)</option>
                </select>
              </div>

              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                Showing{' '}
                <strong style={{ color: '#ffffff' }}>
                  {totalMpsUsersCount}
                </strong>{' '}
                users
              </div>
            </div>

            {/* MPS User Assignment Table */}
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
                      <th style={{ padding: '0.9rem 1rem' }}>Department & Designation</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Mini-Factory</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Current MPS Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Quick Role Assignment</th>
                      <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      if (loadingMpsUsers) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                              Loading users for MPS role assignment...
                            </td>
                          </tr>
                        );
                      }

                      if (mpsUsers.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                              No users match the search and filter criteria.
                            </td>
                          </tr>
                        );
                      }

                      return mpsUsers.map((u) => {
                        const isSuper = u.is_superadmin || u.role_category === 'superadmin';
                        const mpsRoleObj = u.module_roles?.find((r) => r.module_code === 'mps');
                        const currentRole = mpsRoleObj ? mpsRoleObj.role_name : 'none';
                        const badge = currentRole !== 'none' ? getMpsRoleBadge(currentRole as MpsRole) : null;
                        const isUpdating = updatingMpsUserId === u.id;

                        return (
                          <tr
                            key={u.id}
                            style={{
                              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                            }}
                          >
                            {/* User Identity */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div
                                  style={{
                                    width: '34px',
                                    height: '34px',
                                    borderRadius: '50%',
                                    backgroundColor: isSuper ? '#ef4444' : '#1e293b',
                                    border: isSuper ? '1px solid #f87171' : '1px solid rgba(255,255,255,0.1)',
                                    color: '#ffffff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                    fontSize: '0.8rem',
                                  }}
                                >
                                  {u.first_name ? u.first_name[0].toUpperCase() : u.username[0].toUpperCase()}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, color: '#f8fafc' }}>{u.full_name || u.username}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                    @{u.username} • {u.email || 'no email'}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Emp ID */}
                            <td style={{ padding: '0.8rem 1rem', fontFamily: "'JetBrains Mono', monospace", color: '#cbd5e1' }}>
                              {u.employee_id}
                            </td>

                            {/* Department & Designation */}
                            <td style={{ padding: '0.8rem 1rem', color: '#94a3b8' }}>
                              <div>{u.department || '—'}</div>
                              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.designation || 'Staff'}</div>
                            </td>

                            {/* Mini-Factory */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <span
                                style={{
                                  padding: '0.2rem 0.55rem',
                                  borderRadius: '6px',
                                  backgroundColor: 'rgba(56, 189, 248, 0.12)',
                                  border: '1px solid rgba(56, 189, 248, 0.3)',
                                  color: '#38bdf8',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                }}
                              >
                                {u.mini_factory || '—'}
                              </span>
                            </td>

                            {/* Current MPS Role Badge */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {isSuper ? (
                                <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <span>⚡</span> SUPERADMIN (ROOT)
                                </span>
                              ) : badge ? (
                                <span
                                  style={{
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    background: badge.bg,
                                    border: `1px solid ${badge.border}`,
                                    color: badge.text,
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                  }}
                                >
                                  <span>{badge.icon}</span>
                                  {badge.label}
                                </span>
                              ) : (
                                <span style={{ padding: '0.25rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.72rem' }}>
                                  ⚪ Unassigned
                                </span>
                              )}
                            </td>

                            {/* Quick Inline Assignment */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <select
                                  disabled={isUpdating}
                                  value={currentRole}
                                  onChange={(e) => handleAssignMpsRole(u, e.target.value)}
                                  style={{
                                    padding: '0.4rem 0.65rem',
                                    borderRadius: '0.4rem',
                                    background: '#0a0f1d',
                                    border: currentRole !== 'none' ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(255, 255, 255, 0.12)',
                                    color: currentRole !== 'none' ? '#fbbf24' : '#cbd5e1',
                                    fontSize: '0.78rem',
                                    fontWeight: currentRole !== 'none' ? 600 : 400,
                                    outline: 'none',
                                    cursor: isUpdating ? 'not-allowed' : 'pointer',
                                    opacity: isUpdating ? 0.6 : 1,
                                  }}
                                >
                                  <option value="none">🚫 No Role (Unassigned)</option>
                                  <option value="demand_planner">📈 Demand Planner</option>
                                  <option value="supply_planner">🚚 Supply / Buyer</option>
                                  <option value="production">🏭 Production & Shop Floor</option>
                                  <option value="management">🛡️ Plant Management</option>
                                </select>
                                {isUpdating && (
                                  <span style={{ fontSize: '0.72rem', color: '#fbbf24', fontStyle: 'italic' }}>
                                    Saving...
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Actions */}
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                              <button
                                onClick={() => openMpsModal(u)}
                                title="Open Detailed MPS Role Assignment Modal"
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: '6px',
                                  background: 'rgba(245, 158, 11, 0.12)',
                                  border: '1px solid rgba(245, 158, 11, 0.3)',
                                  color: '#fbbf24',
                                  fontWeight: 600,
                                  fontSize: '0.75rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  cursor: 'pointer',
                                }}
                              >
                                <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>tune</span>
                                Configure
                              </button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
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
                  Showing {mpsUsers.length} of {totalMpsUsersCount} users
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    disabled={mpsPage <= 1}
                    onClick={() => setMpsPage((p) => Math.max(1, p - 1))}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: mpsPage <= 1 ? '#475569' : '#ffffff',
                      cursor: mpsPage <= 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>Page {mpsPage}</span>
                  <button
                    disabled={mpsPage * mpsPageSize >= totalMpsUsersCount}
                    onClick={() => setMpsPage((p) => p + 1)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: mpsPage * mpsPageSize >= totalMpsUsersCount ? '#475569' : '#ffffff',
                      cursor: mpsPage * mpsPageSize >= totalMpsUsersCount ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
  );
}
