
export function SuperAdminRolesTab() {
  return (
          <div style={{ backgroundColor: '#11192e', borderRadius: '1rem', border: '1px solid rgba(255, 255, 255, 0.08)', padding: '2rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff', marginBottom: '1.5rem' }}>
              Extensible Module RBAC & Mini-Factory Scoping Model
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
              {/* SuperAdmin Card */}
              <div style={{ backgroundColor: '#0d1527', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '0.75rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#ef4444' }}>admin_panel_settings</span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#f87171' }}>SuperAdmin (Platform Root)</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                  Platform-wide user management, role assignments, forced password changes, instant session revocation, and security audit inspection.
                </p>
                <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#38bdf8' }}>
                  Scope: Global (Unrestricted across all mini-factories and modules)
                </div>
              </div>

              {/* Coordinator Card */}
              <div style={{ backgroundColor: '#0d1527', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '0.75rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#3b82f6' }}>tune</span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#60a5fa' }}>Module Coordinator</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                  Approval, CFT assignment, verification gating, rework requests, and lifecycle transitions for their module.
                </p>
                <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#34d399' }}>
                  Scope: Restricted strictly to assigned Mini-Factory (e.g. MF2 Coordinator manages only MF2 records)
                </div>
              </div>

              {/* Committee Card */}
              <div style={{ backgroundColor: '#0d1527', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '0.75rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#a855f7' }}>rate_review</span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#c084fc' }}>Committee Member</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                  Reviewing suggestions, qualitative scoring, feasibility ratings, and action item completion.
                </p>
                <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#34d399' }}>
                  Scope: Scoped to designated factory domain
                </div>
              </div>

              {/* Initiator Card */}
              <div style={{ backgroundColor: '#0d1527', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: '0.75rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                  <span className="material-symbols-outlined" style={{ color: '#94a3b8' }}>edit_note</span>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#e2e8f0' }}>Initiator / Operator</h3>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: '1.4' }}>
                  Draft creation, photo upload, idea submission, and tracking progress of own submitted records.
                </p>
                <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                  Scope: Operator level in assigned plant
                </div>
              </div>
            </div>
          </div>
  );
}
