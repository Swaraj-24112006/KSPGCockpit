
import type React from 'react';
import {
  MPS_ROLE_DEFINITIONS,
  CHECKLIST_ROLE_DEFINITIONS,
  DAILY_MD_ROLE_DEFINITIONS,
} from '../../lib/rbac';
import type { SuperAdminCreateFormState } from './superAdminFormDefaults';

interface SuperAdminCreateUserModalProps {
  showCreateModal: boolean;
  setShowCreateModal: (v: boolean) => void;
  createForm: SuperAdminCreateFormState;
  setCreateForm: React.Dispatch<React.SetStateAction<SuperAdminCreateFormState>>;
  createFieldErrors: Record<string, string>;
  setCreateFieldErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  savingCreate: boolean;
  handleCreateUser: (e: React.FormEvent) => void;
}

export function SuperAdminCreateUserModal({
  showCreateModal,
  setShowCreateModal,
  createForm,
  setCreateForm,
  createFieldErrors,
  setCreateFieldErrors,
  savingCreate,
  handleCreateUser,
}: SuperAdminCreateUserModalProps) {
  return (
    <>
      {showCreateModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: '#11192e', borderRadius: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.1)', width: '100%', maxWidth: '640px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>Create New Platform User</h3>
              </div>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '20px' }}>✕</button>
            </div>

            <form onSubmit={handleCreateUser}>
              {/* Row 1: Username + Employee ID */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. john.doe"
                    value={createForm.username}
                    onChange={(e) => {
                      setCreateForm({ ...createForm, username: e.target.value });
                      if (createFieldErrors.username) setCreateFieldErrors((p) => { const n = { ...p }; delete n.username; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: createFieldErrors.username ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {createFieldErrors.username && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{createFieldErrors.username}</div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Employee ID *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EMP-902"
                    value={createForm.employee_id}
                    onChange={(e) => {
                      setCreateForm({ ...createForm, employee_id: e.target.value });
                      if (createFieldErrors.employee_id) setCreateFieldErrors((p) => { const n = { ...p }; delete n.employee_id; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: createFieldErrors.employee_id ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {createFieldErrors.employee_id && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{createFieldErrors.employee_id}</div>
                  )}
                </div>
              </div>

              {/* Row 2: Password + Mini-Factory */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Password *</label>
                  <input
                    type="text"
                    required
                    placeholder="Set temporary or permanent password"
                    value={createForm.password}
                    onChange={(e) => {
                      setCreateForm({ ...createForm, password: e.target.value });
                      if (createFieldErrors.password) setCreateFieldErrors((p) => { const n = { ...p }; delete n.password; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: createFieldErrors.password ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {createFieldErrors.password && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{createFieldErrors.password}</div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Mini-Factory (optional)</label>
                  <select
                    value={createForm.mini_factory}
                    onChange={(e) => setCreateForm({ ...createForm, mini_factory: e.target.value })}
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
              </div>

              {/* Row 3: First Name + Last Name */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>First Name (optional)</label>
                  <input
                    type="text"
                    placeholder="First Name"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Last Name (optional)</label>
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 4: Email + Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Email Address (optional)</label>
                  <input
                    type="email"
                    placeholder="employee@kspg.com"
                    value={createForm.email}
                    onChange={(e) => {
                      setCreateForm({ ...createForm, email: e.target.value });
                      if (createFieldErrors.email) setCreateFieldErrors((p) => { const n = { ...p }; delete n.email; return n; });
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: createFieldErrors.email ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                  {createFieldErrors.email && (
                    <div style={{ color: '#ef4444', fontSize: '0.74rem', marginTop: '0.25rem' }}>{createFieldErrors.email}</div>
                  )}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Phone Number (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 5: Department + Designation */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Department (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Production, Maintenance, QA"
                    value={createForm.department}
                    onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Designation (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Technician, Engineer"
                    value={createForm.designation}
                    onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 6: Plant + Area */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Plant (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Plant 1, Pune Main"
                    value={createForm.plant}
                    onChange={(e) => setCreateForm({ ...createForm, plant: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>Area (optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Line 4 Assembly"
                    value={createForm.area}
                    onChange={(e) => setCreateForm({ ...createForm, area: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              {/* Row 7: Module Role Dropdowns */}
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.6rem', marginTop: '0.5rem' }}>
                Module Access Roles (optional)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#fbbf24' }}>⚡</span> Kaizen Role
                  </label>
                  <select
                    value={createForm.kaizen_role}
                    onChange={(e) => setCreateForm({ ...createForm, kaizen_role: e.target.value })}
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
                    value={createForm.ppsr_role}
                    onChange={(e) => setCreateForm({ ...createForm, ppsr_role: e.target.value })}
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
                    value={createForm.mps_role}
                    onChange={(e) => setCreateForm({ ...createForm, mps_role: e.target.value })}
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
                    value={createForm.checklist_role}
                    onChange={(e) => setCreateForm({ ...createForm, checklist_role: e.target.value })}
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
                    value={createForm.safety_desk_role}
                    onChange={(e) => setCreateForm({ ...createForm, safety_desk_role: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', background: '#0a0f1d', border: '1px solid rgba(245, 158, 11, 0.4)', color: '#ffffff', outline: 'none' }}
                  >
                    <option value="none">🚫 No Access / Not set</option>
                    <option value="initiator">👷 Safety Initiator (Raise Observations & Near Miss)</option>
                    <option value="committee">👥 Safety Review Committee (Collective Review)</option>
                    <option value="coordinator">🛡️ Safety Coordinator (Full Safety Operations)</option>
                    <option value="medical_officer">🩺 Medical Officer (OHC Accident & Medical Reports)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '0.4rem', fontWeight: 600 }}>
                    <span style={{ color: '#f43f5e' }}>🚩</span> Red Flag Role
                  </label>
                  <select
                    value={createForm.redflag_role}
                    onChange={(e) => setCreateForm({ ...createForm, redflag_role: e.target.value })}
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
                    value={createForm.daily_md_role}
                    onChange={(e) => setCreateForm({ ...createForm, daily_md_role: e.target.value })}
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
                  onClick={() => setShowCreateModal(false)}
                  style={{ padding: '0.6rem 1.25rem', borderRadius: '0.5rem', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#cbd5e1', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCreate}
                  style={{ padding: '0.6rem 1.5rem', borderRadius: '0.5rem', background: '#ef4444', border: 'none', color: '#ffffff', fontWeight: 700, cursor: savingCreate ? 'not-allowed' : 'pointer', opacity: savingCreate ? 0.65 : 1 }}
                >
                  {savingCreate ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
