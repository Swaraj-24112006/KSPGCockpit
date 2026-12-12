
import { CHECKLIST_ROLE_DEFINITIONS, getChecklistRoleBadge, type ChecklistRole } from '../../lib/rbac';
import type { UserRow } from './types';

interface SuperAdminChecklistRoleModalProps {
  showChecklistModal: boolean;
  setShowChecklistModal: (v: boolean) => void;
  selectedUserForChecklist: UserRow | null;
  newChecklistRole: string;
  setNewChecklistRole: (v: string) => void;
  updatingChecklistUserId: number | null;
  checklistSuccessToast: string | null;
  handleAssignChecklistRole: (user: UserRow, roleName: string) => void;
}

export function SuperAdminChecklistRoleModal({
  showChecklistModal,
  setShowChecklistModal,
  selectedUserForChecklist,
  newChecklistRole,
  setNewChecklistRole,
  updatingChecklistUserId,
  checklistSuccessToast,
  handleAssignChecklistRole,
}: SuperAdminChecklistRoleModalProps) {
  return (
    <>
      {showChecklistModal && selectedUserForChecklist && (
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
              border: '1px solid rgba(168, 85, 247, 0.3)',
              width: '100%',
              maxWidth: '560px',
              padding: '2rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ padding: '0.4rem', borderRadius: '8px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.3)', color: '#c084fc', display: 'flex' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '22px' }}>fact_check</span>
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
                    Assign Checklist Role
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setShowChecklistModal(false)}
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
                  {selectedUserForChecklist.full_name || selectedUserForChecklist.username}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                  Emp ID: <strong style={{ color: '#cbd5e1' }}>{selectedUserForChecklist.employee_id}</strong> • Scope: <strong style={{ color: '#38bdf8' }}>{selectedUserForChecklist.mini_factory || 'MF1'}</strong> • Dept: <strong style={{ color: '#cbd5e1' }}>{selectedUserForChecklist.department || '—'}</strong>
                </div>
              </div>
              <div>
                {(() => {
                  const chkR = selectedUserForChecklist.module_roles?.find((r) => r.module_code === 'checklist');
                  if (!chkR || chkR.role_name === 'none') {
                    return (
                      <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.05)', color: '#94a3b8', fontSize: '0.72rem' }}>
                        Current: Unassigned
                      </span>
                    );
                  }
                  const b = getChecklistRoleBadge(chkR.role_name as ChecklistRole);
                  return (
                    <span style={{ padding: '0.2rem 0.55rem', borderRadius: '6px', background: b.bg, border: `1px solid ${b.border}`, color: b.text, fontSize: '0.72rem', fontWeight: 700 }}>
                      Current: {b.label}
                    </span>
                  );
                })()}
              </div>
            </div>

            {/* Access Rules Banner */}
            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'rgba(168, 85, 247, 0.08)',
                border: '1px solid rgba(168, 85, 247, 0.25)',
                borderRadius: '0.5rem',
                fontSize: '0.75rem',
                color: '#e9d5ff',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px', color: '#c084fc' }}>verified_user</span>
              <div>
                <strong>Policy Enforcement:</strong> Coordinators have access to all tabs. Operators are locked strictly to the Fill Checklist screen.
              </div>
            </div>

            {/* Checklist Role Selection Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.25rem' }}>
              {/* Coordinator Card */}
              <div
                onClick={() => setNewChecklistRole('coordinator')}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: newChecklistRole === 'coordinator' ? 'rgba(139, 92, 246, 0.15)' : '#0d1527',
                  border: newChecklistRole === 'coordinator' ? '2px solid #8b5cf6' : '1px solid rgba(255, 255, 255, 0.06)',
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
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(139, 92, 246, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                    }}
                  >
                    👑
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: newChecklistRole === 'coordinator' ? '#ffffff' : '#e2e8f0', fontSize: '0.86rem' }}>
                      Coordinator (Full Access)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                      Complete access to all tabs: Master Portal, Plant Dashboard, Fill Checklist, Coordinator Admin.
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: newChecklistRole === 'coordinator' ? '5px solid #8b5cf6' : '2px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: newChecklistRole === 'coordinator' ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Operator Card */}
              <div
                onClick={() => setNewChecklistRole('operator')}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: newChecklistRole === 'operator' ? 'rgba(16, 185, 129, 0.15)' : '#0d1527',
                  border: newChecklistRole === 'operator' ? '2px solid #10b981' : '1px solid rgba(255, 255, 255, 0.06)',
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
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(16, 185, 129, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                    }}
                  >
                    📱
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: newChecklistRole === 'operator' ? '#ffffff' : '#e2e8f0', fontSize: '0.86rem' }}>
                      Operator (Fill Checklist Only)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                      Strictly restricted to the station checklist verification screen; dashboard & admin are hidden.
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: newChecklistRole === 'operator' ? '5px solid #10b981' : '2px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: newChecklistRole === 'operator' ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Option to Revoke */}
              <div
                onClick={() => setNewChecklistRole('none')}
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: newChecklistRole === 'none' ? 'rgba(239, 68, 68, 0.15)' : '#0d1527',
                  border: newChecklistRole === 'none' ? '2px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.06)',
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
                    <div style={{ fontWeight: 700, color: newChecklistRole === 'none' ? '#f87171' : '#94a3b8', fontSize: '0.85rem' }}>
                      Revoke Checklist Role (Unassigned)
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      Remove Checklist module access rights for this user account.
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: newChecklistRole === 'none' ? '5px solid #ef4444' : '2px solid rgba(255, 255, 255, 0.2)',
                    backgroundColor: newChecklistRole === 'none' ? '#ffffff' : 'transparent',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setShowChecklistModal(false)}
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
                disabled={updatingChecklistUserId === selectedUserForChecklist.id}
                onClick={() => handleAssignChecklistRole(selectedUserForChecklist, newChecklistRole)}
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: '0.5rem',
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: updatingChecklistUserId === selectedUserForChecklist.id ? 'not-allowed' : 'pointer',
                  opacity: updatingChecklistUserId === selectedUserForChecklist.id ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)',
                }}
              >
                {updatingChecklistUserId === selectedUserForChecklist.id ? 'Saving...' : 'Confirm Role Assignment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Checklist Success Toast ──────────────────────────────────────────── */}
      {checklistSuccessToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            zIndex: 9999,
            backgroundColor: '#0d1527',
            border: '1px solid rgba(168, 85, 247, 0.4)',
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
              backgroundColor: 'rgba(168, 85, 247, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c084fc',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>check</span>
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{checklistSuccessToast}</div>
        </div>
      )}
    </>
  );
}
