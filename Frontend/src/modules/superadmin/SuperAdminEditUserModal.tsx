import type React from 'react';
import type { AuthUser } from '../../lib/auth';
import { Banner, Button, Dialog, Field, Input, Select } from '../../ui';
import { SuperAdminDailyMdScopeFields } from './SuperAdminDailyMdScopeFields';
import {
  SuperAdminFiveSScopeFields,
  applyFiveSRoleScopeDefaults,
} from './SuperAdminFiveSScopeFields';
import { getRoleDisplayName } from './superAdminRoleLabels';
import type { SuperAdminEditFormState } from './superAdminFormDefaults';
import type { UserRow } from './types';

interface SuperAdminEditUserModalProps {
  currentUser?: AuthUser | null;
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
  currentUser,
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
  const isSelf = Boolean(currentUser && selectedUser && currentUser.id === selectedUser.id);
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
                disabled={isSelf}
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
                disabled={isSelf}
                value={editForm.role_name}
                onChange={(e) => {
                  const nextRoleName = e.target.value;
                  if (nextRoleName === 'superadmin') {
                    setEditForm({
                      ...editForm,
                      role_name: nextRoleName,
                      fives_role: 'coordinator',
                      fives_mf: 'ALL',
                      fives_shift: 'ALL',
                    });
                  } else {
                    setEditForm({ ...editForm, role_name: nextRoleName });
                  }
                }}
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
            {isSelf && (
              <Banner tone="info">
                Users cannot modify their own role or Mini-Factory / shift assignments.
              </Banner>
            )}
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
                  disabled={isSelf}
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
                  <option value="shift_supervisor">Shift supervisor (MF &amp; Shift A/B/C/All)</option>
                  <option value="team_leader">Team leader (MF &amp; Shift A/B/C/All)</option>
                  <option value="hr_team">HR team member (Plant-wide Biometric &amp; Data Hub)</option>
                  <option value="procurement_team">Purchase &amp; procurement (Plant-wide RMPM &amp; Inv Tower)</option>
                </Select>
              </Field>

              <div className="sm:col-span-2 lg:col-span-3">
                <SuperAdminDailyMdScopeFields
                  role={editForm.daily_md_role}
                  mfValue={editForm.daily_md_mf}
                  shiftValue={editForm.daily_md_shift}
                  disabled={isSelf}
                  onChangeMf={(nextMf) => setEditForm({ ...editForm, daily_md_mf: nextMf })}
                  onChangeShift={(nextShift) => setEditForm({ ...editForm, daily_md_shift: nextShift })}
                />
              </div>

              <Field label="NCM quarantine role">
                <Select
                  value={editForm.ncm_role}
                  onChange={(e) => setEditForm({ ...editForm, ncm_role: e.target.value })}
                >
                  <option value="none">No access / Not set</option>
                  <option value="ncm_coordinator">NCM Coordinator</option>
                  <option value="scanner">Scanner</option>
                  <option value="cft_member">CFT Member</option>
                  <option value="qa">QA</option>
                </Select>
              </Field>

              <Field label="5S Central role">
                <Select
                  disabled={isSelf || editForm.role_name === 'superadmin' || Boolean(selectedUser.is_superadmin)}
                  value={editForm.role_name === 'superadmin' || selectedUser.is_superadmin ? 'coordinator' : editForm.fives_role}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    const nextScope = applyFiveSRoleScopeDefaults(
                      nextRole,
                      editForm.fives_mf,
                      editForm.fives_shift,
                      editForm.mini_factory || 'MF1',
                      editForm.fives_role
                    );
                    setEditForm({
                      ...editForm,
                      fives_role: nextRole,
                      fives_mf: nextScope.mf,
                      fives_shift: nextScope.shift,
                    });
                  }}
                >
                  <option value="none">No access / Not set</option>
                  <option value="coordinator">5S Coordinator (All factories · All shifts)</option>
                  <option value="plant_head">Plant Head (All factories · All shifts)</option>
                  <option value="mf_manager">Minifactory Manager (MF scoped · All shifts)</option>
                  <option value="shift_supervisor">Shift Supervisor (MF &amp; Shift / All shifts)</option>
                  <option value="team_leader">Team Leader (MF &amp; Shift / All shifts)</option>
                  <option value="auditor">5S Auditor (MF &amp; Shift / All shifts)</option>
                </Select>
              </Field>

              <div className="sm:col-span-2 lg:col-span-3">
                <SuperAdminFiveSScopeFields
                  role={editForm.fives_role}
                  mfValue={editForm.fives_mf}
                  shiftValue={editForm.fives_shift}
                  disabled={isSelf}
                  onChangeMf={(nextMf) => setEditForm({ ...editForm, fives_mf: nextMf })}
                  onChangeShift={(nextShift) => setEditForm({ ...editForm, fives_shift: nextShift })}
                />
              </div>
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
