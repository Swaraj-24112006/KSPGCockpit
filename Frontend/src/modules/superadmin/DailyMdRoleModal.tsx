
import {
  DAILY_MD_ROLE_DEFINITIONS,
  type DailyMdRole,
  getDailyMdRoleBadge,
} from '../../lib/rbac';
import type { UserRow } from './types';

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
