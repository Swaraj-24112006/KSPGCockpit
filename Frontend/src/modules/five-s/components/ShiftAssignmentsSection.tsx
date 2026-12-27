import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { Badge, Banner, Button, Card, Field, Select, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AssignmentCoverageSummary,
  CockpitFiveSUser,
  ShiftAssignmentItem,
  ShiftCode,
  ZoneCode,
  ZoneItem,
} from '../types';

interface ShiftAssignmentsSectionProps {
  isCoordinator: boolean;
  zones: ZoneItem[];
  assignments: ShiftAssignmentItem[];
  coverage: AssignmentCoverageSummary | null;
  cockpitUsers: CockpitFiveSUser[];
  onReload: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
}

const ROLE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'team_leader', label: 'Team Leader' },
  { value: 'shift_supervisor', label: 'Shift Supervisor' },
  { value: 'mf_manager', label: 'MF Manager' },
  { value: 'coordinator', label: '5S Coordinator' },
  { value: 'auditor', label: '5S Auditor' },
];

export const ShiftAssignmentsSection: React.FC<ShiftAssignmentsSectionProps> = ({
  isCoordinator,
  zones,
  assignments,
  coverage,
  cockpitUsers,
  onReload,
  onNotify,
}) => {
  const [newRole, setNewRole] = useState('team_leader');
  const [newShift, setNewShift] = useState<ShiftCode | 'ALL'>('A');
  const [newZoneAssign, setNewZoneAssign] = useState<ZoneCode | ''>('MF1');
  const [selectedUsername, setSelectedUsername] = useState('');
  const [saving, setSaving] = useState(false);

  const eligibleCockpitUsers = useMemo(
    () => cockpitUsers.filter((u) => u.five_s_role === newRole),
    [cockpitUsers, newRole]
  );

  const selectedCockpitUser = useMemo(
    () => eligibleCockpitUsers.find((u) => u.username === selectedUsername) || null,
    [eligibleCockpitUsers, selectedUsername]
  );

  const handleSelectRole = (roleVal: string) => {
    setNewRole(roleVal);
    setSelectedUsername('');
    if (roleVal === 'coordinator') {
      setNewZoneAssign('');
      setNewShift('ALL');
    } else if (roleVal === 'mf_manager') {
      setNewShift('ALL');
    }
  };

  const handleSelectCockpitUser = (usernameVal: string) => {
    setSelectedUsername(usernameVal);
    const match = eligibleCockpitUsers.find((u) => u.username === usernameVal);
    if (!match) return;
    if (match.five_s_mfs.includes('ALL')) {
      setNewZoneAssign('');
    } else if (match.five_s_mfs[0]) {
      setNewZoneAssign(match.five_s_mfs[0] as ZoneCode);
    }
    if (match.five_s_shifts.includes('ALL')) {
      setNewShift('ALL');
    } else if (match.five_s_shifts[0]) {
      setNewShift(match.five_s_shifts[0] as ShiftCode);
    }
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCockpitUser) {
      onNotify('Select an active Cockpit user holding this 5S role.', 'danger');
      return;
    }
    setSaving(true);
    try {
      await fiveSApi.createAssignment({
        zone: newZoneAssign || null,
        sub_line: null,
        shift: newShift,
        role: newRole,
        user_id: selectedCockpitUser.user_id,
        username: selectedCockpitUser.username,
        display_name: selectedCockpitUser.display_name,
        active: true,
      });
      setSelectedUsername('');
      onNotify('Shift assignment saved and verified against Cockpit directory.', 'ok');
      await onReload();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to save assignment.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAssignment = async (item: ShiftAssignmentItem) => {
    try {
      await fiveSApi.updateAssignment(item.id, { active: !item.active });
      await onReload();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to update assignment.', 'danger');
    }
  };

  return (
    <div className="space-y-4">
      {coverage && (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                4 x 3 Factory &amp; Shift Finding Coverage Matrix
              </h3>
              <p className="text-xs text-ink-muted">
                Every factory and shift requires a Team Leader, Shift Supervisor, MF Manager, and Coordinator so findings can be assigned.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={coverage.missing_slots_count === 0 ? 'ok' : 'warn'} dot>
                {coverage.ready_cells} / {coverage.total_cells} factory shifts ready
              </Badge>
              <Button variant="ghost" size="sm" icon={RefreshCw} onClick={() => void onReload()}>
                Refresh
              </Button>
            </div>
          </div>

          {coverage.missing_slots_count > 0 && (
            <div className="px-4 pt-3">
              <Banner tone="warn" title="Incomplete 5S governance slots">
                {coverage.missing_slots_count} missing role assignment(s) across active factory shifts. Audits or CAPA findings in incomplete slots will be blocked until filled (either auto-synced from Cockpit SuperAdmin or added below).
              </Banner>
            </div>
          )}

          <div className="p-3">
            <Table>
              <thead>
                <tr>
                  <Th>Zone</Th>
                  <Th>Shift</Th>
                  <Th>Team Leader</Th>
                  <Th>Shift Supervisor</Th>
                  <Th>MF Manager</Th>
                  <Th>5S Coordinator</Th>
                  <Th>Auditor</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {coverage.matrix.map((cell) => (
                  <Tr key={`${cell.zone}-${cell.shift}`} status={cell.ready ? 'ok' : 'warn'}>
                    <Td className="font-semibold">{cell.zone}</Td>
                    <Td>Shift {cell.shift}</Td>
                    {(
                      ['team_leader', 'shift_supervisor', 'mf_manager', 'coordinator'] as const
                    ).map((roleKey) => {
                      const slot = cell.roles[roleKey];
                      return (
                        <Td key={roleKey}>
                          {slot.assigned ? (
                            <span className="text-xs font-medium text-ink">{slot.display_name}</span>
                          ) : (
                            <Badge tone="danger">Missing</Badge>
                          )}
                        </Td>
                      );
                    })}
                    <Td>
                      <Badge tone={cell.has_auditor ? 'ok' : 'neutral'}>
                        {cell.has_auditor ? 'Covered' : 'Optional'}
                      </Badge>
                    </Td>
                    <Td>
                      <Badge tone={cell.ready ? 'ok' : 'warn'}>
                        {cell.ready ? 'Ready' : `${cell.missing_roles.length} missing`}
                      </Badge>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card>
      )}

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Shift assignments ({assignments.length})</h3>
            <p className="text-xs text-ink-muted">
              Cockpit SuperAdmin is the single source of truth for user roles, factories, and shifts. Assign users below from the verified Cockpit 5S directory.
            </p>
          </div>
        </div>

        {isCoordinator && (
          <form
            onSubmit={handleAddAssignment}
            className="p-4 border-b border-line bg-brand-tint/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
          >
            <Field label="5S Role">
              <Select value={newRole} onChange={(e) => handleSelectRole(e.target.value)}>
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Verified Cockpit User" className="lg:col-span-2" required>
              <Select
                value={selectedUsername}
                onChange={(e) => handleSelectCockpitUser(e.target.value)}
                required
              >
                <option value="">
                  {eligibleCockpitUsers.length === 0
                    ? 'No active Cockpit users hold this 5S role'
                    : 'Select user from SuperAdmin directory...'}
                </option>
                {eligibleCockpitUsers.map((u) => (
                  <option key={u.username} value={u.username}>
                    {u.display_name} (@{u.username}) · {u.five_s_mfs.join('/')} · Sh {u.five_s_shifts.join('/')}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Zone">
              <Select
                value={newZoneAssign}
                onChange={(e) => setNewZoneAssign(e.target.value as ZoneCode | '')}
              >
                <option value="">Plant-wide</option>
                {zones.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.code}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Shift">
              <Select
                value={newShift}
                onChange={(e) => setNewShift(e.target.value as ShiftCode | 'ALL')}
              >
                <option value="A">Shift A</option>
                <option value="B">Shift B</option>
                <option value="C">Shift C</option>
                <option value="ALL">All Shifts</option>
              </Select>
            </Field>

            <Button type="submit" variant="primary" icon={Plus} loading={saving} disabled={!selectedCockpitUser || saving}>
              {saving ? 'Saving...' : 'Assign user'}
            </Button>
          </form>
        )}

        <Table className="border-0 rounded-none">
          <thead>
            <tr>
              <Th>Zone</Th>
              <Th>Shift</Th>
              <Th>Role</Th>
              <Th>Username</Th>
              <Th>Display name</Th>
              <Th>Status</Th>
              {isCoordinator && <Th className="text-right">Action</Th>}
            </tr>
          </thead>
          <tbody>
            {assignments.length === 0 ? (
              <TableEmpty colSpan={isCoordinator ? 7 : 6}>
                <span className="text-xs text-ink-muted">No shift assignments recorded yet.</span>
              </TableEmpty>
            ) : (
              assignments.map((a) => (
                <Tr key={a.id}>
                  <Td>{a.zone || 'Plant-wide'}</Td>
                  <Td>{a.shift === 'ALL' ? 'All Shifts' : `Shift ${a.shift}`}</Td>
                  <Td>{a.role}</Td>
                  <Td className="font-semibold">{a.username}</Td>
                  <Td>{a.display_name}</Td>
                  <Td>
                    <Badge tone={a.active ? 'ok' : 'neutral'}>
                      {a.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </Td>
                  {isCoordinator && (
                    <Td className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleToggleAssignment(a)}
                      >
                        {a.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </Td>
                  )}
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
};
