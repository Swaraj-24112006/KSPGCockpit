
import { MPS_ROLE_DEFINITIONS } from '../../lib/rbac';

interface SuperAdminMpsOverviewProps {
  modRolesSummary: Record<string, Record<string, number>>;
  onNavigateToMps?: () => void;
}

export function SuperAdminMpsOverview({
  modRolesSummary,
  onNavigateToMps,
}: SuperAdminMpsOverviewProps) {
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
                    <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', display: 'flex' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>inventory_2</span>
                    </div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                      Master Production Schedule (MPS) & Inventory Role Governance
                    </h2>
                  </div>
                </div>

                {onNavigateToMps && (
                  <button
                    onClick={onNavigateToMps}
                    style={{
                      padding: '0.6rem 1.2rem',
                      borderRadius: '0.5rem',
                      background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                      border: 'none',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(245, 158, 11, 0.25)',
                    }}
                  >
                    <span>Launch MPS Workspace</span>
                    <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>open_in_new</span>
                  </button>
                )}
              </div>

              {/* Policy Banner */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem 1.25rem',
                  borderRadius: '0.75rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  fontSize: '0.82rem',
                  color: '#a7f3d0',
                }}
              >
                <span className="material-symbols-outlined" style={{ color: '#34d399', fontSize: '22px' }}>verified_user</span>
                <div>
                  <strong style={{ color: '#34d399' }}>Open Operational Access Active:</strong> All 4 MPS roles currently grant complete, unrestricted access across all MPS planning grids, weekly execution, vendor-buyer allocations, stock buffers, and plan freeze controls. Super Administrators retain global root access across the entire project.
                </div>
              </div>
            </div>

            {/* Role Breakdown KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              {MPS_ROLE_DEFINITIONS.map((def) => {
                const assignedCount = modRolesSummary?.mps?.[def.id] ?? 0;
                return (
                  <div
                    key={def.id}
                    style={{
                      backgroundColor: '#11192e',
                      borderRadius: '0.75rem',
                      border: `1px solid ${def.color}35`,
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', backgroundColor: def.color }} />
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '1.25rem' }}>{def.icon}</span>
                          <span style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.9rem' }}>{def.label}</span>
                        </div>
                        <span
                          style={{
                            padding: '0.2rem 0.55rem',
                            borderRadius: '999px',
                            backgroundColor: `${def.color}20`,
                            border: `1px solid ${def.color}50`,
                            color: def.color,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                          }}
                        >
                          {assignedCount} Assigned
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8', lineHeight: 1.45 }}>
                        {def.description}
                      </p>
                    </div>

                    <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(255, 255, 255, 0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
                      <span style={{ color: '#64748b' }}>Role Key:</span>
                      <code style={{ color: def.color, background: 'rgba(0,0,0,0.3)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>{def.id}</code>
                    </div>
                  </div>
                );
              })}
            </div>
    </>
  );
}
