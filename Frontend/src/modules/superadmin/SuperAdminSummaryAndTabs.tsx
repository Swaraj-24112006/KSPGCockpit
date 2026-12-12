
import { PageHeader } from '../../ui';
import type { SummaryData, UserRow } from './types';

interface SuperAdminSummaryAndTabsProps {
  activeTab: 'users' | 'roles' | 'mps' | 'checklist' | 'daily_md' | 'audit';
  setActiveTab: (tab: 'users' | 'roles' | 'mps' | 'checklist' | 'daily_md' | 'audit') => void;
  summary: SummaryData | null;
  loadingSummary: boolean;
  summaryError: string | null;
  users: UserRow[];
  totalUsersCount: number;
  tempPasswordSuccess: { username: string; tempPass: string } | null;
  setTempPasswordSuccess: (val: { username: string; tempPass: string } | null) => void;
  modRolesSummary: Record<string, Record<string, number>>;
  fetchSummary: () => void;
}

export function SuperAdminSummaryAndTabs({
  activeTab,
  setActiveTab,
  summary,
  loadingSummary,
  summaryError,
  users,
  totalUsersCount,
  tempPasswordSuccess,
  setTempPasswordSuccess,
  modRolesSummary,
  fetchSummary,
}: SuperAdminSummaryAndTabsProps) {
  return (
    <>
        <div data-theme="control-room" className="mb-6">
          <PageHeader
            title="SuperAdmin Governance"
          />
        </div>
        {/* Summary Error Banner with Retry */}
        {summaryError && (
          <div
            style={{
              marginBottom: '1.5rem',
              padding: '1rem 1.25rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              color: '#fca5a5',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ fontSize: '24px', color: '#ef4444' }}>
                error
              </span>
              <div>
                <div style={{ fontWeight: 700, color: '#fecaca', fontSize: '0.9rem' }}>Summary Metrics Unavailable</div>
                <div style={{ fontSize: '0.8rem', color: '#fca5a5' }}>{summaryError}</div>
              </div>
            </div>
            <button
              onClick={() => fetchSummary()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 1rem',
                backgroundColor: 'rgba(239, 68, 68, 0.25)',
                border: '1px solid rgba(239, 68, 68, 0.5)',
                borderRadius: '8px',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                refresh
              </span>
              Retry
            </button>
          </div>
        )}

        {/* Executive Metric Cards Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
          {/* Card 1: Users */}
          <div
            style={{
              backgroundColor: '#11192e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '1rem',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Total Platform Users
              </span>
              <span className="material-symbols-outlined" style={{ color: '#38bdf8', fontSize: '20px' }}>
                group
              </span>
            </div>
            <div style={{ margin: '0.75rem 0' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>
                {loadingSummary ? '...' : summary?.kpi?.total_users ?? 0}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.8rem', fontSize: '0.75rem' }}>
              <span style={{ color: '#34d399', fontWeight: 600 }}>🟢 {summary?.kpi?.active_users ?? 0} Active</span>
              <span style={{ color: '#f87171', fontWeight: 600 }}>🔴 {summary?.kpi?.disabled_users ?? 0} Disabled</span>
            </div>
          </div>

          {/* Card 2: Mini-Factories */}
          <div
            style={{
              backgroundColor: '#11192e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '1rem',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Mini-Factory Distribution
              </span>
              <span className="material-symbols-outlined" style={{ color: '#a855f7', fontSize: '20px' }}>
                factory
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.75rem 0' }}>
              {['MF1', 'MF2', 'MF3', 'Central'].map((mf) => (
                <div
                  key={mf}
                  style={{
                    padding: '0.3rem 0.6rem',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    fontSize: '0.75rem',
                    color: '#e2e8f0',
                  }}
                >
                  <strong>{mf}:</strong> {summary?.mini_factory_distribution?.[mf] ?? 0}
                </div>
              ))}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>All users assigned to isolated factory scopes</div>
          </div>

          {/* Card 3: Modules */}
          <div
            style={{
              backgroundColor: '#11192e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '1rem',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Module Role Coverage
              </span>
              <span className="material-symbols-outlined" style={{ color: '#fbbf24', fontSize: '20px' }}>
                extension
              </span>
            </div>
            <div style={{ margin: '0.75rem 0', display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <span style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '0.75rem', fontWeight: 700 }}>
                Kaizen (Active)
              </span>
              <span style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700 }}>
                MPS (Active)
              </span>
              <span style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', fontSize: '0.75rem' }}>
                PPSR
              </span>
              <span style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', fontSize: '0.75rem' }}>
                Safety
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Kaizen: {modRolesSummary?.kaizen?.coordinator ?? 0} Coords • MPS: {(modRolesSummary?.mps?.demand_planner ?? 0) + (modRolesSummary?.mps?.supply_planner ?? 0) + (modRolesSummary?.mps?.production ?? 0) + (modRolesSummary?.mps?.management ?? 0)} Planners • Safety: {(modRolesSummary?.safety_desk?.coordinator ?? 0) + (modRolesSummary?.safety_desk?.committee ?? 0) + (modRolesSummary?.safety_desk?.initiator ?? 0) + (modRolesSummary?.safety_desk?.medical_officer ?? 0)} • RF: {(modRolesSummary?.redflag?.coordinator ?? 0) + (modRolesSummary?.redflag?.quality_reviewer ?? 0) + (modRolesSummary?.redflag?.action_owner ?? 0) + (modRolesSummary?.redflag?.initiator ?? 0)}
            </div>
          </div>

          {/* Card 4: Security */}
          <div
            style={{
              backgroundColor: '#11192e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '1rem',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Security & Session Mesh
              </span>
              <span className="material-symbols-outlined" style={{ color: '#ef4444', fontSize: '20px' }}>
                shield_with_heart
              </span>
            </div>
            <div style={{ margin: '0.75rem 0' }}>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f8fafc' }}>
                {summary?.security?.active_redis_sessions ?? 0} Redis Sessions
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                {summary?.security?.recent_audit_events_24h ?? 0} Audit entries in last 24h
              </div>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#34d399', fontWeight: 600 }}>
              ✓ Immediate Session Revocation on Disable
            </div>
          </div>
        </div>

        {/* Temporary Password Success Notification */}
        {tempPasswordSuccess && (
          <div
            style={{
              backgroundColor: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              borderRadius: '0.75rem',
              padding: '1rem 1.5rem',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="material-symbols-outlined" style={{ color: '#60a5fa', fontSize: '24px' }}>
                key
              </span>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ffffff' }}>
                  Temporary Password Generated for {tempPasswordSuccess.username}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                  Temporary Password:{' '}
                  <code style={{ background: '#0a0f1d', padding: '0.2rem 0.5rem', borderRadius: '4px', color: '#38bdf8', fontWeight: 700 }}>
                    {tempPasswordSuccess.tempPass}
                  </code>{' '}
                  (User must change this on first login)
                </div>
              </div>
            </div>
            <button
              onClick={() => setTempPasswordSuccess(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: '18px',
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* Tab Selection */}
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            marginBottom: '1.5rem',
          }}
        >
          <button
            onClick={() => setActiveTab('users')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'users' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'users' ? '2px solid #ef4444' : '2px solid transparent',
              color: activeTab === 'users' ? '#ffffff' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              table_chart
            </span>
            User Management ({totalUsersCount})
          </button>

          <button
            onClick={() => setActiveTab('mps')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'mps' ? 'rgba(245, 158, 11, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'mps' ? '2px solid #f59e0b' : '2px solid transparent',
              color: activeTab === 'mps' ? '#fbbf24' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              inventory_2
            </span>
            MPS Role Assignment
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'checklist' ? 'rgba(168, 85, 247, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'checklist' ? '2px solid #a855f7' : '2px solid transparent',
              color: activeTab === 'checklist' ? '#c084fc' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              fact_check
            </span>
            Checklist Role Assignment
          </button>

          <button
            onClick={() => setActiveTab('daily_md')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'daily_md' ? 'rgba(16, 185, 129, 0.12)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'daily_md' ? '2px solid #10b981' : '2px solid transparent',
              color: activeTab === 'daily_md' ? '#34d399' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              analytics
            </span>
            Daily MD Role Assignment
          </button>

          <button
            onClick={() => setActiveTab('roles')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'roles' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'roles' ? '2px solid #ef4444' : '2px solid transparent',
              color: activeTab === 'roles' ? '#ffffff' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              admin_panel_settings
            </span>
            Role Matrix & Scopes
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            style={{
              padding: '0.75rem 1.5rem',
              background: activeTab === 'audit' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              border: 'none',
              borderBottom: activeTab === 'audit' ? '2px solid #ef4444' : '2px solid transparent',
              color: activeTab === 'audit' ? '#ffffff' : '#94a3b8',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              history
            </span>
            Audit Logs & Security Trail
          </button>
        </div>
    </>
  );
}
