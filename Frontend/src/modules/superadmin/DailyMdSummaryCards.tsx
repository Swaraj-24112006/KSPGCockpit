
import { DAILY_MD_ROLE_DEFINITIONS } from '../../lib/rbac';

interface DailyMdSummaryCardsProps {
  dmSummary: Record<string, number>;
  superCount: number;
  unassignedCount: number;
  onLaunchDailyMd?: () => void;
}

export function DailyMdSummaryCards({
  dmSummary,
  superCount,
  unassignedCount,
  onLaunchDailyMd,
}: DailyMdSummaryCardsProps) {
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
    </>
  );
}
