
import type React from 'react';
import { getRoleDisplayName } from './superAdminRoleLabels';
import type { SuperAdminEditFormState } from './superAdminFormDefaults';
import type { UserRow } from './types';

interface SuperAdminEditUserModalProps {
  showEditModal: boolean;
  setShowEditModal: (v: boolean) => void;
  selectedUser: UserRow | null;
  editForm: SuperAdminEditFormState;
  setEditForm: React.Dispatch<React.SetStateAction<SuperAdminEditFormState>>;
  editFieldErrors: Record<string, string>;
  setEditFieldErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  savingEdit: boolean;
  handleEditUser: (e: React.FormEvent) => void;
}

export function SuperAdminEditUserModal({
  showEditModal,
  setShowEditModal,
  selectedUser,
  editForm,
  setEditForm,
  editFieldErrors,
  setEditFieldErrors,
  savingEdit,
  handleEditUser,
}: SuperAdminEditUserModalProps) {
  return (
    <>
      {showEditModal && selectedUser && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#11192e', borderRadius: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%', maxWidth: '600px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>Edit User: {selectedUser.username}</h3>
              </div>
              <button onClick={() => setShowEditModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}>✕</button>
            </div>

            <form onSubmit={handleEditUser}>
              {/* Row 1: First Name + Last Name */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>First Name (optional)</label>
                  <input
                    type="text"
                    value={editForm.first_name}
                    onChange={(e) => {
                      setEditForm({ ...editForm, first_name: e.target.value });
                      if (editFieldErrors.first_name) setEditFieldErrors((p) => { const n = { ...p }; delete n.first_name; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: editFieldErrors.first_name ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {editFieldErrors.first_name && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{editFieldErrors.first_name}</div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Last Name (optional)</label>
                  <input
                    type="text"
                    value={editForm.last_name}
                    onChange={(e) => {
                      setEditForm({ ...editForm, last_name: e.target.value });
                      if (editFieldErrors.last_name) setEditFieldErrors((p) => { const n = { ...p }; delete n.last_name; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: editFieldErrors.last_name ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {editFieldErrors.last_name && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{editFieldErrors.last_name}</div>
                  )}
                </div>
              </div>

              {/* Row 2: Email + Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Email Address (optional)</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => {
                      setEditForm({ ...editForm, email: e.target.value });
                      if (editFieldErrors.email) setEditFieldErrors((p) => { const n = { ...p }; delete n.email; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: editFieldErrors.email ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {editFieldErrors.email && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{editFieldErrors.email}</div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Phone Number (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210"
                    value={editForm.phone}
                    onChange={(e) => {
                      setEditForm({ ...editForm, phone: e.target.value });
                      if (editFieldErrors.phone) setEditFieldErrors((p) => { const n = { ...p }; delete n.phone; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: editFieldErrors.phone ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {editFieldErrors.phone && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{editFieldErrors.phone}</div>
                  )}
                </div>
              </div>

              {/* Row 3: Department + Designation */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Department (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Production, Maintenance"
                    value={editForm.department}
                    onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Designation (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Engineer"
                    value={editForm.designation}
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 4: Plant + Area */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Plant (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Plant 1, Pune Main"
                    value={editForm.plant}
                    onChange={(e) => setEditForm({ ...editForm, plant: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Area (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Line 4 Assembly"
                    value={editForm.area}
                    onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 5: Mini-Factory */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Mini-Factory Scope (optional)</label>
                <select
                  value={editForm.mini_factory}
                  onChange={(e) => setEditForm({ ...editForm, mini_factory: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none' }}
                >
                  <option value="">Not set / None</option>
                  <option value="MF1">MF1 (Mini-Factory 1)</option>
                  <option value="MF2">MF2 (Mini-Factory 2)</option>
                  <option value="MF3">MF3 (Mini-Factory 3)</option>
                  <option value="M/C">M/C (Machining)</option>
                  <option value="Mntc">Mntc (Maintenance)</option>
                  <option value="QA">QA (Quality)</option>
                  <option value="Central">Plant Central / Shared</option>
                </select>
              </div>

              {/* Row 5b: Primary System Role */}
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                  Primary System Role (optional)
                </label>
                <select
                  value={editForm.role_name}
                  onChange={(e) => setEditForm({ ...editForm, role_name: e.target.value })}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none' }}
                >
                  <option value="">Not set / None</option>
                  <option value="initiator">Initiator / Operator</option>
                  <option value="reviewer">Reviewer / Manager</option>
                  <option value="kaizen_lead">Kaizen Lead / CFT Member</option>
                  <option value="cft_member">CFT Member</option>
                  <option value="verifier">Verifier</option>
                  <option value="admin">Administrator</option>
                  <option value="superadmin">Super Administrator</option>
                </select>
              </div>

              {/* Row 6: Module Role Dropdowns */}
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem', marginTop: '0.5rem' }}>
                Module Access Roles (optional)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#fbbf24' }}>⚡</span> Kaizen Role
                  </label>
                  <select
                    value={editForm.kaizen_role}
                    onChange={(e) => setEditForm({ ...editForm, kaizen_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(251, 191, 36, 0.3)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="initiator">Initiator / Operator</option>
                    <option value="committee">Committee Member / Reviewer</option>
                    <option value="coordinator">Module Coordinator / Lead</option>
                    <option value="admin">Module Administrator</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#60a5fa' }}>🔧</span> PPSR Role
                  </label>
                  <select
                    value={editForm.ppsr_role}
                    onChange={(e) => setEditForm({ ...editForm, ppsr_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(96, 165, 250, 0.3)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="initiator">Initiator / Operator</option>
                    <option value="committee">Committee Member / Reviewer</option>
                    <option value="coordinator">Module Coordinator / Lead</option>
                    <option value="admin">Module Administrator</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#f59e0b' }}>📦</span> MPS Role
                  </label>
                  <select
                    value={editForm.mps_role}
                    onChange={(e) => setEditForm({ ...editForm, mps_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="demand_planner">📈 Demand Planner</option>
                    <option value="supply_planner">🚚 Supply / Buyer</option>
                    <option value="production">🏭 Production & Shop Floor</option>
                    <option value="management">🛡️ Plant Management</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#c084fc' }}>📋</span> Checklist Role
                  </label>
                  <select
                    value={editForm.checklist_role}
                    onChange={(e) => setEditForm({ ...editForm, checklist_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(168, 85, 247, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="coordinator">👑 Coordinator (Full Access)</option>
                    <option value="operator">📱 Operator (Fill Only)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#f59e0b' }}>🛡️</span> Safety Desk Role
                  </label>
                  <select
                    value={editForm.safety_desk_role}
                    onChange={(e) => setEditForm({ ...editForm, safety_desk_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="initiator">👷 Safety Initiator (Raise Observations & Near Miss)</option>
                    <option value="committee">👥 Safety Review Committee (Collective Review)</option>
                    <option value="coordinator">🛡️ Safety Coordinator (Full Safety Operations)</option>
                    <option value="medical_officer">🩺 Medical Officer (OHC Accident & Medical Reports)</option>
                    {editForm.safety_desk_role &&
                      !['none', 'initiator', 'committee', 'coordinator', 'medical_officer'].includes(editForm.safety_desk_role) && (
                        <option value={editForm.safety_desk_role}>
                          {getRoleDisplayName('safety_desk', editForm.safety_desk_role)} (Legacy)
                        </option>
                    )}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#f43f5e' }}>🚩</span> Red Flag Role
                  </label>
                  <select
                    value={editForm.redflag_role}
                    onChange={(e) => setEditForm({ ...editForm, redflag_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(244, 63, 94, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="initiator">🚩 Red Flag Initiator</option>
                    <option value="action_owner">🛠️ Red Flag Action Owner</option>
                    <option value="quality_reviewer">🔬 Red Flag Quality Reviewer</option>
                    <option value="coordinator">👑 Red Flag Coordinator (Full Access)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#34d399' }}>📊</span> Daily MD Report Role
                  </label>
                  <select
                    value={editForm.daily_md_role}
                    onChange={(e) => setEditForm({ ...editForm, daily_md_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="operator">👁️ Dashboard Viewer (Operator - Read Only)</option>
                    <option value="mf_manager">🏭 Mini-Factory Manager (MF Scoped)</option>
                    <option value="demand_planner">📈 Demand Planner (Upload Production Plans)</option>
                    <option value="coordinator">👑 Coordinator (Full Admin Access)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '0.5rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  style={{ padding: '0.6rem 1.5rem', borderRadius: '0.5rem', background: '#3b82f6', border: 'none', color: '#ffffff', fontWeight: 700, cursor: savingEdit ? 'not-allowed' : 'pointer', opacity: savingEdit ? 0.65 : 1 }}
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
