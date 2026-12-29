import type React from 'react';
import { Banner, Button, Dialog, Field, Input, Select } from '../../ui';
import { SuperAdminDailyMdScopeFields } from './SuperAdminDailyMdScopeFields';
import {
  SuperAdminFiveSScopeFields,
  applyFiveSRoleScopeDefaults,
} from './SuperAdminFiveSScopeFields';
import type { SuperAdminCreateFormState } from './superAdminFormDefaults';

interface SuperAdminCreateUserModalProps {
  showCreateModal: boolean;
  setShowCreateModal: (v: boolean) => void;
  createForm: SuperAdminCreateFormState;
  setCreateForm: React.Dispatch<React.SetStateAction<SuperAdminCreateFormState>>;
  createFieldErrors: Record<string, string>;
  setCreateFieldErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  createFormError: string | null;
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
  createFormError,
  savingCreate,
  handleCreateUser,
}: SuperAdminCreateUserModalProps) {
  const clearErr = (key: string) => {
    if (createFieldErrors[key]) {
      setCreateFieldErrors((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <Dialog
      open={showCreateModal}
      onClose={() => setShowCreateModal(false)}
      title="Create new platform user"
      size="lg"
    >
      <form onSubmit={handleCreateUser} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        {createFormError && (
          <Banner tone="danger" title="Unable to create user">
            {createFormError}
          </Banner>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Username" required error={createFieldErrors.username}>
            <Input
              type="text"
              required
              placeholder="e.g. john.doe"
              value={createForm.username}
              onChange={(e) => {
                setCreateForm({ ...createForm, username: e.target.value });
                clearErr('username');
              }}
            />
          </Field>

          <Field label="Employee ID" required error={createFieldErrors.employee_id}>
            <Input
              type="text"
              required
              placeholder="e.g. EMP-902"
              value={createForm.employee_id}
              onChange={(e) => {
                setCreateForm({ ...createForm, employee_id: e.target.value });
                clearErr('employee_id');
              }}
            />
          </Field>

          <Field label="Password" required error={createFieldErrors.password}>
            <Input
              type="text"
              required
              placeholder="Set temporary or permanent password"
              value={createForm.password}
              onChange={(e) => {
                setCreateForm({ ...createForm, password: e.target.value });
                clearErr('password');
              }}
            />
          </Field>

          <Field label="Mini-factory (optional)">
            <Select
              value={createForm.mini_factory}
              onChange={(e) => setCreateForm({ ...createForm, mini_factory: e.target.value })}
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

          <Field label="First name (optional)">
            <Input
              type="text"
              placeholder="First name"
              value={createForm.first_name}
              onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
            />
          </Field>

          <Field label="Last name (optional)">
            <Input
              type="text"
              placeholder="Last name"
              value={createForm.last_name}
              onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
            />
          </Field>

          <Field label="Email address (optional)" error={createFieldErrors.email}>
            <Input
              type="email"
              placeholder="employee@kspg.com"
              value={createForm.email}
              onChange={(e) => {
                setCreateForm({ ...createForm, email: e.target.value });
                clearErr('email');
              }}
            />
          </Field>

          <Field label="Phone number (optional)">
            <Input
              type="text"
              placeholder="e.g. +91 98765 43210"
              value={createForm.phone}
              onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
            />
          </Field>

          <Field label="Department (optional)">
            <Input
              type="text"
              placeholder="e.g. Production, Maintenance, QA"
              value={createForm.department}
              onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
            />
          </Field>

          <Field label="Designation (optional)">
            <Input
              type="text"
              placeholder="e.g. Senior Technician, Engineer"
              value={createForm.designation}
              onChange={(e) => setCreateForm({ ...createForm, designation: e.target.value })}
            />
          </Field>

          <Field label="Plant (optional)">
            <Input
              type="text"
              placeholder="e.g. Plant 1, Pune Main"
              value={createForm.plant}
              onChange={(e) => setCreateForm({ ...createForm, plant: e.target.value })}
            />
          </Field>

          <Field label="Area (optional)">
            <Input
              type="text"
              placeholder="e.g. Line 4 Assembly"
              value={createForm.area}
              onChange={(e) => setCreateForm({ ...createForm, area: e.target.value })}
            />
          </Field>
        </div>

        <div className="pt-2 border-t border-line space-y-2.5">
          <div className="text-xs font-semibold text-ink-muted">Module access roles (optional)</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <Field label="Kaizen role">
              <Select
                value={createForm.kaizen_role}
                onChange={(e) => setCreateForm({ ...createForm, kaizen_role: e.target.value })}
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
                value={createForm.ppsr_role}
                onChange={(e) => setCreateForm({ ...createForm, ppsr_role: e.target.value })}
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
                value={createForm.mps_role}
                onChange={(e) => setCreateForm({ ...createForm, mps_role: e.target.value })}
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
                value={createForm.checklist_role}
                onChange={(e) => setCreateForm({ ...createForm, checklist_role: e.target.value })}
              >
                <option value="none">No access / Not set</option>
                <option value="coordinator">Coordinator (full access)</option>
                <option value="operator">Operator (fill only)</option>
              </Select>
            </Field>

            <Field label="Safety desk role">
              <Select
                value={createForm.safety_desk_role}
                onChange={(e) => setCreateForm({ ...createForm, safety_desk_role: e.target.value })}
              >
                <option value="none">No access / Not set</option>
                <option value="initiator">Safety initiator</option>
                <option value="committee">Safety review committee</option>
                <option value="coordinator">Safety coordinator</option>
                <option value="medical_officer">Medical officer</option>
              </Select>
            </Field>

            <Field label="Red flag role">
              <Select
                value={createForm.redflag_role}
                onChange={(e) => setCreateForm({ ...createForm, redflag_role: e.target.value })}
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
                value={createForm.daily_md_role}
                onChange={(e) => setCreateForm({ ...createForm, daily_md_role: e.target.value })}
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
                role={createForm.daily_md_role}
                mfValue={createForm.daily_md_mf}
                shiftValue={createForm.daily_md_shift}
                onChangeMf={(nextMf) => setCreateForm({ ...createForm, daily_md_mf: nextMf })}
                onChangeShift={(nextShift) => setCreateForm({ ...createForm, daily_md_shift: nextShift })}
              />
            </div>

            <Field label="NCM quarantine role" error={createFieldErrors.ncm_role}>
              <Select
                value={createForm.ncm_role}
                onChange={(e) => {
                  setCreateForm({ ...createForm, ncm_role: e.target.value });
                  clearErr('ncm_role');
                }}
              >
                <option value="none">No access / Not set</option>
                <option value="ncm_coordinator">NCM Coordinator</option>
                <option value="scanner">Scanner</option>
                <option value="cft_member">CFT Member</option>
                <option value="qa">QA</option>
              </Select>
            </Field>

            <Field label="5S Central role" error={createFieldErrors.fives_role}>
              <Select
                value={createForm.fives_role}
                onChange={(e) => {
                  const nextRole = e.target.value;
                  const nextScope = applyFiveSRoleScopeDefaults(
                    nextRole,
                    createForm.fives_mf,
                    createForm.fives_shift,
                    createForm.mini_factory || 'MF1',
                    createForm.fives_role
                  );
                  setCreateForm({
                    ...createForm,
                    fives_role: nextRole,
                    fives_mf: nextScope.mf,
                    fives_shift: nextScope.shift,
                  });
                  clearErr('fives_role');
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
                role={createForm.fives_role}
                mfValue={createForm.fives_mf}
                shiftValue={createForm.fives_shift}
                onChangeMf={(nextMf) => setCreateForm({ ...createForm, fives_mf: nextMf })}
                onChangeShift={(nextShift) => setCreateForm({ ...createForm, fives_shift: nextShift })}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
          <Button variant="secondary" type="button" onClick={() => setShowCreateModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={savingCreate}>
            {savingCreate ? 'Creating...' : 'Create user'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
