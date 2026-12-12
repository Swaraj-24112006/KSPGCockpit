
import { getDailyMdRoleBadge, type DailyMdRole } from '../../lib/rbac';
import { DailyMdSummaryCards } from './DailyMdSummaryCards';
import { DailyMdRoleModal } from './DailyMdRoleModal';
import type { SummaryData, UserRow } from './types';

export { DailyMdRoleModal };

interface DailyMdRoleTabProps {
  summary: SummaryData | null;
  users: UserRow[];
  totalCount: number;
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  searchQuery: string;
  filterRole: string;
  updatingUserId: number | null;
  onSearchChange: (val: string) => void;
  onFilterRoleChange: (val: string) => void;
  onPageChange: (nextPage: number) => void;
  onRetry: () => void;
  onQuickAssign: (user: UserRow, roleName: string, miniFactory?: string) => void;
  onOpenModal: (user: UserRow) => void;
  onLaunchDailyMd?: () => void;
}

export function DailyMdRoleTab({
  summary,
  users,
  totalCount,
  loading,
  error,
  page,
  pageSize,
  searchQuery,
  filterRole,
  updatingUserId,
  onSearchChange,
  onFilterRoleChange,
  onPageChange,
  onRetry,
  onQuickAssign,
  onOpenModal,
  onLaunchDailyMd,
}: DailyMdRoleTabProps) {
  const modSummary = summary?.module_roles_summary || (summary as any)?.moduleRolesSummary || {};
  const dmSummary = modSummary?.daily_md || {};
  const superCount = summary?.kpi?.superadmin_count ?? (summary?.kpi as any)?.superadminCount ?? 1;
  const totalU = summary?.kpi?.total_users ?? (summary?.kpi as any)?.totalUsers ?? 0;
  const assignedSum =
    (dmSummary.operator ?? 0) +
    (dmSummary.mf_manager ?? 0) +
    (dmSummary.demand_planner ?? 0) +
    (dmSummary.coordinator ?? 0);
  const unassignedCount = Math.max(0, totalU - assignedSum);

  return (
    <div>
      <DailyMdSummaryCards
        dmSummary={dmSummary}
        superCount={superCount}
        unassignedCount={unassignedCount}
        onLaunchDailyMd={onLaunchDailyMd}
      />

      {/* Error Banner */}
      {error && (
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
          <span>{error}</span>
          <button
            onClick={onRetry}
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

      {/* User Directory Table */}
      <div
        style={{
          backgroundColor: '#11192e',
          borderRadius: '0.75rem',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          overflow: 'hidden',
        }}
      >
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
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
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

            <select
              value={filterRole}
              onChange={(e) => onFilterRoleChange(e.target.value)}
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
              <option value="ALL">All Users</option>
              <option value="operator">Dashboard Viewer (Operator)</option>
              <option value="mf_manager">Mini-Factory Manager (MF Manager)</option>
              <option value="demand_planner">Demand Planner</option>
              <option value="coordinator">Coordinator</option>
              <option value="none">No Access (Unassigned)</option>
            </select>

            {(searchQuery || filterRole !== 'ALL') && (
              <button
                onClick={() => {
                  onSearchChange('');
                  onFilterRoleChange('ALL');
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
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
            Showing <strong style={{ color: '#ffffff' }}>{totalCount}</strong> users
          </div>
        </div>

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
                <th style={{ padding: '0.9rem 1rem' }}>Mini-Factory Scope</th>
                <th style={{ padding: '0.9rem 1rem' }}>Current Daily MD Role</th>
                <th style={{ padding: '0.9rem 1rem' }}>Quick Role Assignment</th>
                <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    Loading users for Daily MD Report role assignment...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                    No users match the search and filter criteria.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const dmRole = u.module_roles?.find((r) => r.module_code === 'daily_md');
                  const isSuper = u.is_superadmin || u.role_category === 'superadmin';
                  const badge = dmRole && dmRole.role_name !== 'none' ? getDailyMdRoleBadge(dmRole.role_name as DailyMdRole) : null;
                  const isUpdating = updatingUserId === u.id;
                  const mfScope = dmRole?.mini_factory || u.mini_factory || 'MF1';

                  return (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '0.8rem 1rem' }}>
                        <div style={{ fontWeight: 700, color: '#f8fafc' }}>{u.full_name || u.username}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          @{u.username} • {u.department || 'Plant'}
                        </div>
                      </td>
                      <td style={{ padding: '0.8rem 1rem', fontFamily: "'JetBrains Mono', monospace", color: '#cbd5e1' }}>
                        {u.employee_id}
                      </td>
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
                          {mfScope || '—'}
                        </span>
                      </td>
                      <td style={{ padding: '0.8rem 1rem' }}>
                        {isSuper ? (
                          <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#f87171', fontWeight: 800, fontSize: '0.72rem' }}>
                            SUPERADMIN (ROOT)
                          </span>
                        ) : badge ? (
                          <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: badge.bg, border: `1px solid ${badge.border}`, color: badge.text, fontWeight: 700, fontSize: '0.75rem' }}>
                            {badge.label}
                          </span>
                        ) : (
                          <span style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.75rem' }}>
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.8rem 1rem' }}>
                        {isSuper ? (
                          <span style={{ color: '#64748b', fontSize: '0.75rem', fontStyle: 'italic' }}>
                            Global root privileges
                          </span>
                        ) : (
                          <select
                            disabled={isUpdating}
                            value={dmRole?.role_name || 'none'}
                            onChange={(e) => onQuickAssign(u, e.target.value, mfScope)}
                            style={{
                              padding: '0.4rem 0.65rem',
                              borderRadius: '0.4rem',
                              background: '#0a0f1d',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              color: '#ffffff',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              outline: 'none',
                              cursor: isUpdating ? 'wait' : 'pointer',
                              opacity: isUpdating ? 0.5 : 1,
                            }}
                          >
                            <option value="none">No Access Required</option>
                            <option value="operator">Dashboard Viewer (Operator)</option>
                            <option value="mf_manager">Mini-Factory Manager (MF Manager)</option>
                            <option value="demand_planner">Demand Planner</option>
                            <option value="coordinator">Coordinator</option>
                          </select>
                        )}
                      </td>
                      <td style={{ padding: '0.8rem 1rem', textAlign: 'right' }}>
                        <button
                          onClick={() => onOpenModal(u)}
                          style={{
                            padding: '0.35rem 0.75rem',
                            borderRadius: '6px',
                            background: 'rgba(16, 185, 129, 0.12)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            color: '#34d399',
                            fontWeight: 600,
                            fontSize: '0.75rem',
                            cursor: 'pointer',
                          }}
                        >
                          Configure
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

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
            Showing {users.length} of {totalCount} users
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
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
              disabled={page * pageSize >= totalCount}
              onClick={() => onPageChange(page + 1)}
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: page * pageSize >= totalCount ? '#475569' : '#ffffff',
                cursor: page * pageSize >= totalCount ? 'not-allowed' : 'pointer',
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
