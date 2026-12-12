
import { MPS_ROLE_DEFINITIONS, getMpsRoleBadge, type MpsRole } from '../../lib/rbac';
import type { UserRow } from './types';

interface SuperAdminMpsRoleModalProps {
  showMpsModal: boolean;
  setShowMpsModal: (v: boolean) => void;
  selectedUserForMps: UserRow | null;
  newMpsRole: string;
  setNewMpsRole: (v: string) => void;
  updatingMpsUserId: number | null;
  mpsSuccessToast: string | null;
  handleAssignMpsRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminMpsRoleModal({
  showMpsModal,
  setShowMpsModal,
  selectedUserForMps,
  newMpsRole,
  setNewMpsRole,
  updatingMpsUserId,
  mpsSuccessToast,
  handleAssignMpsRole,
}: SuperAdminMpsRoleModalProps) {
  return (
    <>
      {showMpsModal && selectedUserForMps && (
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
              border: '1px solid rgba(245, 158, 11, 0.3)',
              width: '100%',
              maxWidth: '560px',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(245, 158, 11, 0.15)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', display: 'flex' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>inventory_2</span>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                    Assign MPS Role
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowMpsModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}
              >
                ✕
              </button>
            </div>

            {/* Target User Info Card */}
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
                  {selectedUserForMps.full_name || selectedUserForMps.username}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                  Emp ID: <strong style={{ color: '#cbd5e1' }}>{selectedUserForMps.employee_id}</strong> • Scope: <strong style={{ color: '#38bdf8' }}>{selectedUserForMps.mini_factory || 'MF1'}</strong> • Dept: <strong style={{ color: '#cbd5e1' }}>{selectedUserForMps.department || '—'}</strong>
                </div>
              </div>
              <div>
                {(() => {
                  const mpsR = selectedUserForMps.module_roles?.find((r) => r.module_code === 'mps');
                  if (!mpsR || mpsR.role_name === 'none') {
                    return (
                      <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', fontSize: '0.72rem' }}>
                        Current: Unassigned
                      </span>
                    );
                  }
                  const b = getMpsRoleBadge(mpsR.role_name as MpsRole);
                  return (
                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: b.bg, border: `1px solid ${b.border}`, color: b.text, fontSize: '0.72rem', fontWeight: 700 }}>
                      Current: {b.label}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Open Access Banner */}
            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                color: '#a7f3d0',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#34d399' }}>check_circle</span>
              <div>
                All 4 designated roles currently possess full access to all MPS screens, plans, forecasts, freeze controls, and data.
              </div>
            </div>

            {/* 4 Role Selection Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.25rem' }}>
              {MPS_ROLE_DEFINITIONS.map((def) => {
                const isSelected = newMpsRole === def.id;
                return (
                  <div
                    key={def.id}
                    onClick={() => setNewMpsRole(def.id)}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: '0.75rem',
                      backgroundColor: isSelected ? `${def.color}15` : '#0d1527',
                      border: isSelected ? `2px solid ${def.color}` : '1px solid rgba(255, 255, 255, 0.06)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: `${def.color}25`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1rem',
                        }}
                      >
                        {def.icon}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: isSelected ? '#ffffff' : '#e2e8f0', fontSize: '0.85rem' }}>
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
                        border: isSelected ? `5px solid ${def.color}` : '2px solid rgba(255, 255, 255, 0.2)',
                        backgroundColor: isSelected ? '#ffffff' : 'transparent',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                );
              })}

              {/* Option to Revoke */}
              <div
                onClick={() => setNewMpsRole('none')}
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: newMpsRole === 'none' ? 'rgba(239, 68, 68, 0.15)' : '#0d1527',
                  border: newMpsRole === 'none' ? '2px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.06)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.9rem',
                    }}
                  >
                    🚫
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: newMpsRole === 'none' ? '#f87171' : '#94a3b8', fontSize: '0.85rem' }}>
                      Revoke MPS Role (Unassigned)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      Remove MPS access rights for this user account.
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: newMpsRole === 'none' ? '5px solid #ef4444' : '2px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: newMpsRole === 'none' ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowMpsModal(false)}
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
                disabled={updatingMpsUserId === selectedUserForMps.id}
                onClick={() => handleAssignMpsRole(selectedUserForMps, newMpsRole)}
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: '0.5rem',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: updatingMpsUserId === selectedUserForMps.id ? 'not-allowed' : 'pointer',
                  opacity: updatingMpsUserId === selectedUserForMps.id ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                }}
              >
                {updatingMpsUserId === selectedUserForMps.id ? 'Saving...' : 'Confirm Role Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Success Toast ───────────────────────────────────────────────────── */}
      {mpsSuccessToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            zIndex: 9999,
            backgroundColor: '#0d1527',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '0.75rem',
            padding: '1rem 1.25rem',
            color: '#ffffff',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: 'rgba(16, 185, 129, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#34d399',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check</span>
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{mpsSuccessToast}</div>
        </div>
      )}
    </>
  );
}
