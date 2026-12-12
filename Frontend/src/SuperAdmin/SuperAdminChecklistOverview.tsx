
import type { SummaryData } from './types';

interface SuperAdminChecklistOverviewProps {
  summary: SummaryData | null;
  modRolesSummary: Record<string, Record<string, number>>;
  checklistUsersError: string | null;
  fetchChecklistUsers: () => void;
  onNavigateToChecklist?: () => void;
}

export function SuperAdminChecklistOverview({
  summary,
  modRolesSummary,
  checklistUsersError,
  fetchChecklistUsers,
  onNavigateToChecklist,
}: SuperAdminChecklistOverviewProps) {
  return (
    <>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                    <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', color: '#c084fc', display: 'flex' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>fact_check</span>
                    </div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                      Daily Work Management (DWM) — Checklist Role Governance
                    </h2>
                  </div>
                </div>

                {onNavigateToChecklist && (
                  <button
                    onClick={onNavigateToChecklist}
                    style={{
                      padding: '0.6rem 1.2rem',
                      borderRadius: '0.5rem',
                      background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                      border: 'none',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)',
                    }}
                  >
                    <span>Launch Checklist Workspace</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>open_in_new</span>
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
                  backgroundColor: 'rgba(168, 85, 247, 0.08)',
                  border: '1px solid rgba(168, 85, 247, 0.25)',
                  fontSize: '0.82rem',
                  color: '#e9d5ff',
                }}
              >
                <span className="material-symbols-outlined" style={{ color: '#a855f7', fontSize: '22px', marginTop: '2px' }}>security</span>
                <div style={{ lineHeight: '1.5' }}>
                  <strong style={{ color: '#c084fc' }}>Strict Role-Based Access Control Enforced:</strong>
                  <ul style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
                    <li>
                      <strong style={{ color: '#ffffff' }}>Coordinator:</strong> Unrestricted access across all Checklist tabs — <em>Master Portal, Plant Dashboard, Fill Checklist, and Coordinator Admin</em>.
                    </li>
                    <li>
                      <strong style={{ color: '#ffffff' }}>Operator:</strong> Restricted strictly to the <em>Fill Checklist</em> verification screen. All configuration, plant metrics, and coordinator administration tabs are hidden.
                    </li>
                    <li>
                      <strong style={{ color: '#ffffff' }}>SuperAdmin Root:</strong> Retains global master oversight across all minifactories, stations, and administrative controls.
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Role Breakdown KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              {/* Coordinator KPI Card */}
              {(() => {
                const coordCount = modRolesSummary?.checklist?.coordinator ?? 0;
                return (
                  <div
                    style={{
                      backgroundColor: '#11192e',
                      borderRadius: '0.75rem',
                      border: '1px solid rgba(139, 92, 246, 0.35)',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#8b5cf6' }} />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '1.3rem' }}>👑</span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            background: 'rgba(139, 92, 246, 0.15)',
                            color: '#c4b5fd',
                          }}
                        >
                          FULL ACCESS
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>
                        Checklist Coordinator
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
                        Access to all tabs: Master Portal, Plant Dashboard, Fill Checklist, Coordinator Admin.
                      </div>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#c4b5fd' }}>
                        {coordCount}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>active assignments</span>
                    </div>
                  </div>
                );
              })()}

              {/* Operator KPI Card */}
              {(() => {
                const opCount = modRolesSummary?.checklist?.operator ?? 0;
                return (
                  <div
                    style={{
                      backgroundColor: '#11192e',
                      borderRadius: '0.75rem',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#10b981' }} />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '1.3rem' }}>📱</span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#6ee7b7',
                          }}
                        >
                          FILL ONLY
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>
                        Checklist Operator
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
                        Restricted strictly to the station verification checklist; admin & dashboard are hidden.
                      </div>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#6ee7b7' }}>
                        {opCount}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>active assignments</span>
                    </div>
                  </div>
                );
              })()}

              {/* SuperAdmin Root KPI Card */}
              {(() => {
                const superCount = summary?.kpi?.superadmin_count ?? (summary?.kpi as any)?.superadminCount ?? 1;
                return (
                  <div
                    style={{
                      backgroundColor: '#11192e',
                      borderRadius: '0.75rem',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#ef4444' }} />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '1.3rem' }}>⚡</span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            background: 'rgba(239, 68, 68, 0.15)',
                            color: '#f87171',
                          }}
                        >
                          PLATFORM ROOT
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>
                        SuperAdmin Master
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
                        Global root access across all modules, minifactories, checklist views, and governance tools.
                      </div>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#f87171' }}>
                        {superCount}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>administrators</span>
                    </div>
                  </div>
                );
              })()}

              {/* Unassigned Users Card */}
              {(() => {
                const totalU = summary?.kpi?.total_users ?? (summary?.kpi as any)?.totalUsers ?? 0;
                const unassignedCount = Math.max(
                  0,
                  totalU - ((modRolesSummary?.checklist?.coordinator ?? 0) + (modRolesSummary?.checklist?.operator ?? 0))
                );
                return (
                  <div
                    style={{
                      backgroundColor: '#11192e',
                      borderRadius: '0.75rem',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: '#64748b' }} />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '1.3rem' }}>🚫</span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '4px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            color: '#94a3b8',
                          }}
                        >
                          NO ACCESS
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#ffffff' }}>
                        Unassigned Users
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem', lineHeight: '1.4' }}>
                        Users currently without an active Checklist role assignment.
                      </div>
                    </div>
                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#94a3b8' }}>
                        {unassignedCount}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>users</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Error Banner with Retry */}
            {checklistUsersError && (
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
                  <span>{checklistUsersError}</span>
                </div>
                <button
                  onClick={() => fetchChecklistUsers()}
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
    </>
  );
}
