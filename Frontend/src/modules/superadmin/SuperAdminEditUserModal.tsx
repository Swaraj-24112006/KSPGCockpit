import type React from 'react';
import { Button, Dialog, Field, Input, Select } from '../../ui';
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
  const clearErr = (key: string) => {
    if (editFieldErrors[key]) {
      setEditFieldErrors((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <Dialog
      open={Boolean(showEditModal && selectedUser)}
      onClose={() => setShowEditModal(false)}
      title={selectedUser ? `Edit user: ${selectedUser.username}` : 'Edit user'}
      size="lg"
    >
      {selectedUser && (
        <form onSubmit={handleEditUser} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="First name (optional)" error={editFieldErrors.first_name}>
              <Input
                type="text"
                value={editForm.first_name}
                onChange={(e) => {
                  setEditForm({ ...editForm, first_name: e.target.value });
                  clearErr('first_name');
                }}
              />
            </Field>

            <Field label="Last name (optional)" error={editFieldErrors.last_name}>
              <Input
                type="text"
                value={editForm.last_name}
                onChange={(e) => {
                  setEditForm({ ...editForm, last_name: e.target.value });
                  clearErr('last_name');
                }}
              />
            </Field>

            <Field label="Email address (optional)" error={editFieldErrors.email}>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => {
                  setEditForm({ ...editForm, email: e.target.value });
                  clearErr('email');
                }}
              />
            </Field>

            <Field label="Phone number (optional)" error={editFieldErrors.phone}>
              <Input
                type="text"
                placeholder="e.g. +91 98765 43210"
                value={editForm.phone}
                onChange={(e) => {
                  setEditForm({ ...editForm, phone: e.target.value });
                  clearErr('phone');
                }}
              />
            </Field>

            <Field label="Department (optional)">
              <Input
                type="text"
                placeholder="e.g. Production, Maintenance"
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
              />
            </Field>

            <Field label="Designation (optional)">
              <Input
                type="text"
                placeholder="e.g. Senior Engineer"
                value={editForm.designation}
                onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
              />
            </Field>

            <Field label="Plant (optional)">
              <Input
                type="text"
                placeholder="e.g. Plant 1, Pune Main"
                value={editForm.plant}
                onChange={(e) => setEditForm({ ...editForm, plant: e.target.value })}
              />
            </Field>

            <Field label="Area (optional)">
              <Input
                type="text"
                placeholder="e.g. Line 4 Assembly"
                value={editForm.area}
                onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
              />
            </Field>

            <Field label="Mini-factory scope (optional)">
              <Select
                value={editForm.mini_factory}
                onChange={(e) => setEditForm({ ...editForm, mini_factory: e.target.value })}
              >
                <option value="">Not set / None</option>
                <option value="MF1">MF1 (Mini-Factory 1)</option>
                <option value="MF2">MF2 (Mini-Factory 2)</option>
                <option value="MF3">MF3 (Mini-Factory 3)</option>
                <option value="M/C">M/C (Machining)</option>
                <option value="Mntc">Mntc (Maintenance)</option>
                <option value="QA">QA (Quality)</option>
                <option value="Central">Plant Central / Shared</option>
              </Select>
            </Field>

            <Field label="Primary system role (optional)">
              <Select
                value={editForm.role_name}
                onChange={(e) => setEditForm({ ...editForm, role_name: e.target.value })}
              >
                <option value="">Not set / None</option>
                <option value="initiator">Initiator / Operator</option>
                <option value="reviewer">Reviewer / Manager</option>
                <option value="kaizen_lead">Kaizen lead / CFT member</option>
                <option value="cft_member">CFT member</option>
                <option value="verifier">Verifier</option>
                <option value="admin">Administrator</option>
                <option value="superadmin">Super administrator</option>
              </Select>
            </Field>
          </div>

          <div className="pt-2 border-t border-line space-y-2.5">
            <div className="text-xs font-semibold text-ink-muted">Module access roles (optional)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Kaizen role">
                <Select
                  value={editForm.kaizen_role}
                  onChange={(e) => setEditForm({ ...editForm, kaizen_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="initiator">Initiator / Operator</option>
                  <option value="committee">Committee member / reviewer</option>
                  <option value="coordinator">Module coordinator / lead</option>
                  <option value="admin">Module administrator</option>
                </Select>
              </Field>

              <Field label="PPSR role">
                <Select
                  value={editForm.ppsr_role}
                  onChange={(e) => setEditForm({ ...editForm, ppsr_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="initiator">Initiator / Operator</option>
                  <option value="committee">Committee member / reviewer</option>
                  <option value="coordinator">Module coordinator / lead</option>
                  <option value="admin">Module administrator</option>
                </Select>
              </Field>

              <Field label="MPS role">
                <Select
                  value={editForm.mps_role}
                  onChange={(e) => setEditForm({ ...editForm, mps_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="demand_planner">Demand planner</option>
                  <option value="supply_planner">Supply / Buyer</option>
                  <option value="production">Production &amp; shop floor</option>
                  <option value="management">Plant management</option>
                </Select>
              </Field>

              <Field label="Checklist role">
                <Select
                  value={editForm.checklist_role}
                  onChange={(e) => setEditForm({ ...editForm, checklist_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="coordinator">Coordinator (full access)</option>
                  <option value="operator">Operator (fill only)</option>
                </Select>
              </Field>

              <Field label="Safety desk role">
                <Select
                  value={editForm.safety_desk_role}
                  onChange={(e) => setEditForm({ ...editForm, safety_desk_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="initiator">Safety initiator</option>
                  <option value="committee">Safety review committee</option>
                  <option value="coordinator">Safety coordinator</option>
                  <option value="medical_officer">Medical officer</option>
                  {editForm.safety_desk_role &&
                    !['none', 'initiator', 'committee', 'coordinator', 'medical_officer'].includes(editForm.safety_desk_role) && (
                      <option value={editForm.safety_desk_role}>
                        {getRoleDisplayName('safety_desk', editForm.safety_desk_role)} (legacy)
                      </option>
                    )}
                </Select>
              </Field>

              <Field label="Red flag role">
                <Select
                  value={editForm.redflag_role}
                  onChange={(e) => setEditForm({ ...editForm, redflag_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="initiator">Red Flag initiator</option>
                  <option value="action_owner">Red Flag action owner</option>
                  <option value="quality_reviewer">Red Flag quality reviewer</option>
                  <option value="coordinator">Red Flag coordinator</option>
                </Select>
              </Field>

              <Field label="Daily MD report role">
                <Select
                  value={editForm.daily_md_role}
                  onChange={(e) => setEditForm({ ...editForm, daily_md_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="data_admin">Data admin (Plant-wide)</option>
                  <option value="plant_head">Plant head (Plant-wide)</option>
                  <option value="operation_head">Operation head (Read-only oversight)</option>
                  <option value="production_planner">Production planner (Plant-wide)</option>
                  <option value="mf_manager">Mini-Factory manager (MF scoped)</option>
                  <option value="production_coordinator">Production coordinator (MF scoped)</option>
                  <option value="shift_supervisor">Shift supervisor (Plant-wide MFs, Shift A/B/C)</option>
                  <option value="team_leader">Team leader (MF &amp; Shift A/B/C)</option>
                </Select>
              </Field>

              {['mf_manager', 'production_coordinator', 'team_leader'].includes(editForm.daily_md_role) && (
                <Field label="Daily MD Mini-Factory scope">
                  <Select
                    value={editForm.daily_md_mf}
                    onChange={(e) => setEditForm({ ...editForm, daily_md_mf: e.target.value })}
                  >
                    <option value="MF1">MF1 — Mini-Factory 1</option>
                    <option value="MF2">MF2 — Mini-Factory 2</option>
                    <option value="MF3">MF3 — Mini-Factory 3</option>
                    <option value="M/C">M/C — Machining</option>
                  </Select>
                </Field>
              )}

              {['shift_supervisor', 'team_leader'].includes(editForm.daily_md_role) && (
                <Field label="Daily MD shift scope">
                  <Select
                    value={editForm.daily_md_shift}
                    onChange={(e) => setEditForm({ ...editForm, daily_md_shift: e.target.value })}
                  >
                    <option value="A">Shift A</option>
                    <option value="B">Shift B</option>
                    <option value="C">Shift C</option>
                  </Select>
                </Field>
              )}

              <Field label="NCM quarantine role">
                <Select
                  value={editForm.ncm_role}
                  onChange={(e) => setEditForm({ ...editForm, ncm_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="line_operator">Line Operator</option>
                  <option value="mfg_engineer">Manufacturing Engineer</option>
                  <option value="design_engineer">Design Engineer</option>
                  <option value="qa_lead">QA Lead Engineer</option>
                  <option value="plant_manager">Plant Manager</option>
                </Select>
              </Field>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            <Button variant="secondary" type="button" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
