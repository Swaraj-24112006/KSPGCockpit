import React from 'react';
import {
  DAILY_MD_ROLE_DEFINITIONS,
  DailyMdRole,
  getDailyMdRoleBadge,
} from '../lib/rbac';
import type { SummaryData, UserRow } from './types';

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
      {/* Header & Policy Banner */}
      <div
        style={{
          backgroundColor: '#11192e',
          borderRadius: '1rem',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          padding: '1.5rem 1.75rem',
          marginBottom: '1.5rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                padding: '0.4rem',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                display: 'flex',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                analytics
              </span>
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
              Daily MD Report &amp; Executive MIS — Role Governance
            </h2>
          </div>

          {onLaunchDailyMd && (
            <button
              onClick={onLaunchDailyMd}
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: '0.5rem',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer',
              }}
            >
              <span>Launch Daily MD Report</span>
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                open_in_new
              </span>
            </button>
          )}
        </div>

        {/* RBAC Policy Rules Banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.85rem 1.25rem',
            borderRadius: '0.75rem',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
            fontSize: '0.82rem',
            color: '#d1fae5',
          }}
        >
          <span className="material-symbols-outlined" style={{ color: '#34d399', fontSize: '22px', marginTop: '2px' }}>
            security
          </span>
          <div style={{ lineHeight: '1.5' }}>
            <strong style={{ color: '#34d399' }}>Strict 4-Role Access &amp; Mini-Factory Isolation Enforced:</strong>
            <ul style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
              <li>
                <strong style={{ color: '#ffffff' }}>Dashboard Viewer (Operator):</strong> Read-only access to dashboards, reports, metrics, and filters. Cannot upload plans or edit/delete data.
              </li>
              <li>
                <strong style={{ color: '#ffffff' }}>Mini-Factory Manager (MF Manager):</strong> Strictly isolated to their assigned Mini-Factory (e.g., MF1 only, MF2 only). Cannot access other Mini-Factories or upload production plans.
              </li>
              <li>
                <strong style={{ color: '#ffffff' }}>Demand Planner:</strong> Upload, update, and replace production plans (Production Plan, Demand, CRM, Calendar) &amp; run CRM rollover. Cannot modify HR/4M/callouts or manage users.
              </li>
              <li>
                <strong style={{ color: '#ffffff' }}>Coordinator:</strong> Full administrative access across all Mini-Factories, production plans, settings, data consistency, and role governance.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Role Breakdown KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {DAILY_MD_ROLE_DEFINITIONS.map((def) => {
          const count = dmSummary[def.id] ?? 0;
          return (
            <div
              key={def.id}
              style={{
                backgroundColor: '#11192e',
                borderRadius: '0.75rem',
                border: `1px solid ${def.border}`,
                padding: '1.15rem',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: def.color }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '20px', color: def.text }}>
                  {def.icon}
                </span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px',
                    background: def.bg,
                    color: def.text,
                  }}
                >
                  {def.shortLabel.toUpperCase()}
                </span>
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>{def.label}</div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
                {def.description}
              </div>
              <div style={{ marginTop: '0.9rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 900, color: def.text }}>{count}</span>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>active assignments</span>
              </div>
            </div>
          );
        })}

        {/* SuperAdmin / Unassigned summary card */}
        <div
          style={{
            backgroundColor: '#11192e',
            borderRadius: '0.75rem',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            padding: '1.15rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#ef4444' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '20px', color: '#f87171' }}>
              admin_panel_settings
            </span>
            <span style={{ fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
              ROOT / NONE
            </span>
          </div>
          <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>SuperAdmin / Unassigned</div>
          <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
            {superCount} global root admin(s) · {unassignedCount} user(s) without Daily MD role.
          </div>
          <div style={{ marginTop: '0.9rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
            <span style={{ fontSize: '1.5rem', fontWeight: 900, color: '#94a3b8' }}>{unassignedCount}</span>
            <span style={{ fontSize: '0.74rem', color: '#64748b' }}>unassigned users</span>
          </div>
        </div>
      </div>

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

interface DailyMdRoleModalProps {
  open: boolean;
  user: UserRow | null;
  selectedRole: string;
  selectedMf: string;
  saving: boolean;
  onSelectRole: (role: string) => void;
  onSelectMf: (mf: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function DailyMdRoleModal({
  open,
  user,
  selectedRole,
  selectedMf,
  saving,
  onSelectRole,
  onSelectMf,
  onClose,
  onConfirm,
}: DailyMdRoleModalProps) {
  if (!open || !user) return null;

  const dmR = user.module_roles?.find((r) => r.module_code === 'daily_md');
  const currentBadge = dmR && dmR.role_name !== 'none' ? getDailyMdRoleBadge(dmR.role_name as DailyMdRole) : null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(10, 15, 29, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        style={{
          background: '#11192e',
          borderRadius: '1.25rem',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '2rem',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
            Assign Daily MD Report Role
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}
          >
            ✕
          </button>
        </div>

        <div
          style={{
            backgroundColor: '#0d1527',
            borderRadius: '0.75rem',
            padding: '0.85rem 1rem',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            marginBottom: '1.25rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.92rem' }}>
              {user.full_name || user.username}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
              Emp ID: <strong style={{ color: '#cbd5e1' }}>{user.employee_id}</strong> • User MF:{' '}
              <strong style={{ color: '#38bdf8' }}>{user.mini_factory || 'MF1'}</strong>
            </div>
          </div>
          <div>
            {currentBadge ? (
              <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: currentBadge.bg, border: `1px solid ${currentBadge.border}`, color: currentBadge.text, fontSize: '0.72rem', fontWeight: 700 }}>
                Current: {currentBadge.label}
              </span>
            ) : (
              <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', fontSize: '0.72rem' }}>
                Current: Unassigned
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
          {DAILY_MD_ROLE_DEFINITIONS.map((def) => {
            const active = selectedRole === def.id;
            return (
              <div
                key={def.id}
                onClick={() => onSelectRole(def.id)}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: active ? def.bg : '#0d1527',
                  border: active ? `2px solid ${def.color}` : '1px solid rgba(255, 255, 255, 0.06)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="material-symbols-outlined" style={{ color: def.text, fontSize: '20px' }}>
                    {def.icon}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, color: active ? '#ffffff' : '#e2e8f0', fontSize: '0.86rem' }}>
                      {def.label}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                      {def.description}
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    border: active ? `5px solid ${def.color}` : '2px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: active ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            );
          })}

          <div
            onClick={() => onSelectRole('none')}
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '0.75rem',
              backgroundColor: selectedRole === 'none' ? 'rgba(239, 68, 68, 0.15)' : '#0d1527',
              border: selectedRole === 'none' ? '2px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.06)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: selectedRole === 'none' ? '#f87171' : '#94a3b8', fontSize: '0.85rem' }}>
                Revoke Daily MD Report Role
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                Remove Daily MD Report module access for this user.
              </div>
            </div>
            <div
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                border: selectedRole === 'none' ? '5px solid #ef4444' : '2px solid rgba(255, 255, 255, 0.2)',
                backgroundColor: selectedRole === 'none' ? '#ffffff' : 'transparent',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Mini-Factory Scope Selector (crucial for MF Manager) */}
        {selectedRole !== 'none' && (
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
              Mini-Factory Access Scope {selectedRole === 'mf_manager' ? '(Required for MF Manager)' : ''}
            </label>
            <select
              value={selectedMf}
              onChange={(e) => onSelectMf(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem',
                borderRadius: '0.5rem',
                background: '#0a0f1d',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#ffffff',
                outline: 'none',
              }}
            >
              <option value="MF1">MF1 (Mini-Factory 1 only)</option>
              <option value="MF2">MF2 (Mini-Factory 2 only)</option>
              <option value="MF3">MF3 (Mini-Factory 3 only)</option>
              <option value="M/C">M/C (Machining only)</option>
              <option value="ALL">ALL (All Mini-Factories)</option>
            </select>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.6rem 1.25rem',
              borderRadius: '0.5rem',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#cbd5e1',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onConfirm}
            style={{
              padding: '0.6rem 1.5rem',
              borderRadius: '0.5rem',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              border: 'none',
              color: '#ffffff',
              fontWeight: 700,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.6 : 1,
            }}
          >
            {saving ? 'Saving...' : 'Confirm Role Assignment'}
          </button>
        </div>
      </div>
    </div>
  );
}
