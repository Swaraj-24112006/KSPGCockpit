
import type React from 'react';
import {
  getChecklistRoleBadge,
  type ChecklistRole,
} from '../../lib/rbac';
import { SuperAdminChecklistOverview } from './SuperAdminChecklistOverview';
import type { SummaryData, UserRow } from './types';

interface SuperAdminChecklistTabProps {
  summary: SummaryData | null;
  modRolesSummary: Record<string, Record<string, number>>;
  checklistUsers: UserRow[];
  loadingChecklistUsers: boolean;
  checklistUsersError: string | null;
  totalChecklistUsersCount: number;
  checklistPage: number;
  setChecklistPage: React.Dispatch<React.SetStateAction<number>>;
  checklistPageSize: number;
  checklistSearchQuery: string;
  setChecklistSearchQuery: (v: string) => void;
  filterChecklistRole: string;
  setFilterChecklistRole: (v: string) => void;
  updatingChecklistUserId: number | null;
  fetchChecklistUsers: () => void;
  openChecklistModal: (user: UserRow) => void;
  handleAssignChecklistRole: (user: UserRow, roleName: string) => void;
  onNavigateToChecklist?: () => void;
}

export function SuperAdminChecklistTab({
  summary,
  modRolesSummary,
  checklistUsers,
  loadingChecklistUsers,
  checklistUsersError,
  totalChecklistUsersCount,
  checklistPage,
  setChecklistPage,
  checklistPageSize,
  checklistSearchQuery,
  setChecklistSearchQuery,
  filterChecklistRole,
  setFilterChecklistRole,
  updatingChecklistUserId,
  fetchChecklistUsers,
  openChecklistModal,
  handleAssignChecklistRole,
  onNavigateToChecklist,
}: SuperAdminChecklistTabProps) {
  return (
    <div>
      <SuperAdminChecklistOverview
        summary={summary}
        modRolesSummary={modRolesSummary}
        checklistUsersError={checklistUsersError}
        fetchChecklistUsers={fetchChecklistUsers}
        onNavigateToChecklist={onNavigateToChecklist}
      />
            {/* Checklist User Directory & Role Assignment Table */}
            <div
              style={{
                backgroundColor: '#11192e',
                borderRadius: '0.75rem',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
              }}
            >
              {/* Filter Toolbar */}
              <div
                style={{
                  padding: '1rem 1.25rem',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', flex: 1 }}>
                  {/* Search */}
                  <div style={{ position: 'relative', minWidth: '260px', flex: 1, maxWidth: '400px' }}>
                    <span
                      className="material-symbols-outlined"
                      style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontSize: '18px' }}
                    >
                      search
                    </span>
                    <input
                      type="text"
                      placeholder="Search users by name, username, employee ID..."
                      value={checklistSearchQuery}
                      onChange={(e) => setChecklistSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.8rem 0.55rem 2.2rem',
                        borderRadius: '0.5rem',
                        background: '#0a0f1d',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        color: '#ffffff',
                        fontSize: '0.82rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  {/* Checklist Role Filter */}
                  <select
                    value={filterChecklistRole}
                    onChange={(e) => setFilterChecklistRole(e.target.value)}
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
                    <option value="ALL">📋 All Users</option>
                    <option value="coordinator">👑 Coordinator (Full Access)</option>
                    <option value="operator">📱 Operator (Fill Only)</option>
                    <option value="none">🚫 No Access (Unassigned)</option>
                  </select>

                  {(checklistSearchQuery || filterChecklistRole !== 'ALL') && (
                    <button
                      onClick={() => {
                        setChecklistSearchQuery('');
                        setFilterChecklistRole('ALL');
                      }}
                      style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: '0.5rem',
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        color: '#f87171',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>filter_alt_off</span>
                      Clear Filters
                    </button>
                  )}
                </div>

                <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  Showing <strong style={{ color: '#ffffff' }}>{totalChecklistUsersCount}</strong> users
                </div>
              </div>

              {/* Table */}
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
                      <th style={{ padding: '0.9rem 1rem' }}>Department & Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Mini-Factory</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Current Checklist Role</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Quick Role Assignment</th>
                      <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      if (loadingChecklistUsers) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                              Loading users for Checklist role assignment...
                            </td>
                          </tr>
                        );
                      }

                      if (checklistUsers.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                              No users match the search and filter criteria.
                            </td>
                          </tr>
                        );
                      }

                      return checklistUsers.map((u) => {
                        const chkRole = u.module_roles?.find((r) => r.module_code === 'checklist');
                        const isSuper = u.is_superadmin || u.role_category === 'superadmin';
                        const badge = chkRole ? getChecklistRoleBadge(chkRole.role_name as ChecklistRole) : null;
                        const isUpdating = updatingChecklistUserId === u.id;

                        return (
                          <tr
                            key={u.id}
                            style={{
                              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.02)')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            {/* User Identity */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: isSuper ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #8b5cf6, #6366f1)',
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
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <div style={{ color: '#e2e8f0', fontWeight: 600 }}>{u.department || 'Production'}</div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{u.designation || u.role_name}</div>
                            </td>

                            {/* Mini-Factory */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              <span
                                style={{
                                  padding: '0.2rem 0.5rem',
                                  borderRadius: '4px',
                                  background: 'rgba(56, 189, 248, 0.1)',
                                  border: '1px solid rgba(56, 189, 248, 0.25)',
                                  color: '#38bdf8',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                }}
                              >
                                {u.mini_factory || '—'}
                              </span>
                            </td>

                            {/* Current Checklist Role Badge */}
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
                                <span
                                  style={{
                                    padding: '0.25rem 0.6rem',
                                    borderRadius: '6px',
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.08)',
                                    color: '#64748b',
                                    fontSize: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                  }}
                                >
                                  <span>🚫</span> Unassigned
                                </span>
                              )}
                            </td>

                            {/* Quick Inline Role Assignment Dropdown */}
                            <td style={{ padding: '0.8rem 1rem' }}>
                              {isSuper ? (
                                <span style={{ color: '#64748b', fontSize: '0.75rem', fontStyle: 'italic' }}>
                                  Global root privileges cannot be altered
                                </span>
                              ) : (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <select
                                    disabled={isUpdating}
                                    value={chkRole?.role_name || 'none'}
                                    onChange={(e) => handleAssignChecklistRole(u, e.target.value)}
                                    style={{
                                      padding: '0.4rem 0.65rem',
                                      borderRadius: '0.4rem',
                                      background: '#0a0f1d',
                                      border: '1px solid rgba(168, 85, 247, 0.35)',
                                      color: '#ffffff',
                                      fontSize: '0.78rem',
                                      fontWeight: 600,
                                      outline: 'none',
                                      cursor: isUpdating ? 'wait' : 'pointer',
                                      opacity: isUpdating ? 0.5 : 1,
                                    }}
                                  >
                                    <option value="none">🚫 No Access Required</option>
                                    <option value="coordinator">👑 Coordinator (Full Access)</option>
                                    <option value="operator">📱 Operator (Fill Only)</option>
                                  </select>
                                  {isUpdating && (
                                    <span style={{ fontSize: '0.72rem', color: '#c084fc', fontStyle: 'italic' }}>
                                      Saving...
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            {/* Actions Column */}
                            <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                              <button
                                onClick={() => openChecklistModal(u)}
                                title="Open Detailed Checklist Role Assignment Modal"
                                style={{
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: '6px',
                                  background: 'rgba(168, 85, 247, 0.12)',
                                  border: '1px solid rgba(168, 85, 247, 0.3)',
                                  color: '#c084fc',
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
                  Showing {checklistUsers.length} of {totalChecklistUsersCount} users
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    disabled={checklistPage <= 1}
                    onClick={() => setChecklistPage((p) => Math.max(1, p - 1))}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: checklistPage <= 1 ? '#475569' : '#ffffff',
                      cursor: checklistPage <= 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ padding: '0 0.5rem', fontWeight: 600 }}>Page {checklistPage}</span>
                  <button
                    disabled={checklistPage * checklistPageSize >= totalChecklistUsersCount}
                    onClick={() => setChecklistPage((p) => p + 1)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: checklistPage * checklistPageSize >= totalChecklistUsersCount ? '#475569' : '#ffffff',
                      cursor: checklistPage * checklistPageSize >= totalChecklistUsersCount ? 'not-allowed' : 'pointer',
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
