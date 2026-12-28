import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { Button, Card, Field, Input, Select, Stat, Table, TableEmpty, Td, Th, Tr } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { OccurrenceItem, ScheduleItem, ShiftAssignmentItem, ShiftCode, ZoneCode, ZoneItem } from '../types';
import { getTodayIstDateStr } from '../utils/assets';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { StatusBadge } from './StatusBadge';

interface PlannedScheduleViewProps {
  user: FiveSUserContext;
  zones: ZoneItem[];
  schedules: ScheduleItem[];
  occurrences: OccurrenceItem[];
  myDueOccurrences: OccurrenceItem[];
  onStartPlannedAudit: (occ: OccurrenceItem) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
}

function getEligibleAuditors(
  assignments: ShiftAssignmentItem[],
  zone: ZoneCode,
  subLine: string,
  frequency: 'Shift-Wise' | 'Daily' | 'Weekly' | 'Bi-Weekly',
  shift: ShiftCode | 'ALL'
) {
  const neededShifts: ShiftCode[] =
    frequency === 'Shift-Wise' || shift === 'ALL' ? ['A', 'B', 'C'] : [shift];
  const byUser = new Map<string, { username: string; display_name: string; covered: Set<ShiftCode> }>();

  for (const row of assignments) {
    if (!row.active || row.role !== 'auditor') continue;
    if (row.zone !== null && row.zone !== zone) continue;
    if (row.sub_line !== null && row.sub_line !== subLine) continue;

    const entry = byUser.get(row.username) || {
      username: row.username,
      display_name: row.display_name,
      covered: new Set<ShiftCode>(),
    };
    if (row.shift === 'ALL') {
      entry.covered.add('A');
      entry.covered.add('B');
      entry.covered.add('C');
    } else {
      entry.covered.add(row.shift);
    }
    byUser.set(row.username, entry);
  }

  return Array.from(byUser.values())
    .filter((entry) => neededShifts.every((sh) => entry.covered.has(sh)))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
}

export const PlannedScheduleView: React.FC<PlannedScheduleViewProps> = ({
  user,
  zones,
  schedules,
  occurrences,
  myDueOccurrences,
  onStartPlannedAudit,
  onRefresh,
  onNotify,
}) => {
  const isCoordinator = user.five_s_role === 'coordinator';
  const isAuditor = user.five_s_role === 'auditor';
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [reassignRow, setReassignRow] = useState<{ id: number; username: string } | null>(null);

  const [newZone, setNewZone] = useState<ZoneCode>(zones[0]?.code || 'MF1');
  const [newSubLine, setNewSubLine] = useState<string>(zones[0]?.sub_lines[0]?.code || '');
  const [assignments, setAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [newAuditorUsername, setNewAuditorUsername] = useState('');
  const [newFreq, setNewFreq] = useState<'Shift-Wise' | 'Daily' | 'Weekly' | 'Bi-Weekly'>('Daily');
  const [newShift, setNewShift] = useState<ShiftCode>('A');
  const [newDueTime, setNewDueTime] = useState('08:00');
  const [startDate, setStartDate] = useState(getTodayIstDateStr());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isCoordinator) return;
    fiveSApi
      .getAssignments()
      .then((rows) => setAssignments(rows))
      .catch(() => setAssignments([]));
  }, [isCoordinator, showAddForm]);

  const eligibleAuditors = useMemo(
    () => getEligibleAuditors(assignments, newZone, newSubLine, newFreq, newShift),
    [assignments, newZone, newSubLine, newFreq, newShift]
  );

  useEffect(() => {
    if (eligibleAuditors.length === 0) {
      setNewAuditorUsername('');
      return;
    }
    if (!eligibleAuditors.some((a) => a.username === newAuditorUsername)) {
      setNewAuditorUsername(eligibleAuditors[0].username);
    }
  }, [eligibleAuditors, newAuditorUsername]);

  const filteredOccurrences = useMemo(() => {
    return occurrences
      .filter((o) => (zoneFilter === 'ALL' ? true : o.zone === zoneFilter))
      .filter((o) => (!onlyMine ? true : o.auditor_username === user.username));
  }, [occurrences, zoneFilter, onlyMine, user.username]);

  const handleZoneChange = (zCode: ZoneCode) => {
    setNewZone(zCode);
    const z = zones.find((item) => item.code === zCode);
    setNewSubLine(z?.sub_lines[0]?.code || '');
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuditorUsername) return;
    setSaving(true);
    try {
      await fiveSApi.createSchedule({
        sub_line: newSubLine,
        auditor_username: newAuditorUsername,
        frequency: newFreq,
        shift: newFreq === 'Shift-Wise' ? 'ALL' : newShift,
        due_time: newDueTime,
        start_date: startDate,
        active: true,
      });
      setShowAddForm(false);
      onNotify('Audit schedule created and occurrences generated.', 'ok');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to create schedule.', 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSchedule = async (sched: ScheduleItem) => {
    try {
      await fiveSApi.updateSchedule(sched.id, { active: !sched.active });
      onNotify(`Schedule ${sched.code} ${sched.active ? 'deactivated' : 'activated'}.`, 'ok');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to update schedule.', 'danger');
    }
  };

  const handleSaveReassign = async (sched: ScheduleItem, nextUsername: string) => {
    if (!nextUsername) return;
    try {
      await fiveSApi.updateSchedule(sched.id, { auditor_username: nextUsername });
      setReassignRow(null);
      onNotify(`Reassigned ${sched.code} to ${nextUsername}.`, 'ok');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to reassign schedule.', 'danger');
    }
  };

  const overdueCount = occurrences.filter((o) => o.status === 'OVERDUE').length;
  const dueTodayCount = occurrences.filter((o) => o.status === 'DUE_TODAY').length;
  const completedCount = occurrences.filter((o) => o.status === 'COMPLETED').length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="My due / overdue" value={myDueOccurrences.length} />
        <Stat label="Completed occurrences" value={completedCount} tone="ok" />
        <Stat label="Due today" value={dueTodayCount} tone={dueTodayCount > 0 ? 'warn' : 'neutral'} />
        <Stat label="Overdue occurrences" value={overdueCount} tone={overdueCount > 0 ? 'danger' : 'ok'} />
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Scheduled audit occurrences</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={onlyMine ? 'primary' : 'secondary'}
              onClick={() => setOnlyMine((v) => !v)}
            >
              Assigned to me ({occurrences.filter((o) => o.auditor_username === user.username).length})
            </Button>
            <Select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="w-auto min-w-[120px]"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.code}
                </option>
              ))}
            </Select>
            {isCoordinator && (
              <Button type="button" size="sm" icon={Plus} onClick={() => setShowAddForm((v) => !v)}>
                New schedule
              </Button>
            )}
          </div>
        </div>

        {showAddForm && isCoordinator && (
          <form
            onSubmit={handleCreateSchedule}
            className="p-4 border-b border-line bg-brand-tint/35 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-start">
              <Field label="Zone" className="lg:col-span-2">
                <Select value={newZone} onChange={(e) => handleZoneChange(e.target.value as ZoneCode)}>
                  {zones.map((z) => (
                    <option key={z.code} value={z.code}>
                      {z.code}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Sub-line" className="lg:col-span-3">
                <Select value={newSubLine} onChange={(e) => setNewSubLine(e.target.value)}>
                  {(zones.find((z) => z.code === newZone)?.sub_lines || []).map((sl) => (
                    <option key={sl.code} value={sl.code}>
                      {sl.code}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Assigned auditor" className="sm:col-span-2 lg:col-span-4" required>
                <Select
                  value={newAuditorUsername}
                  onChange={(e) => setNewAuditorUsername(e.target.value)}
                  required
                >
                  {eligibleAuditors.length === 0 ? (
                    <option value="">No active auditor covers this zone/shift</option>
                  ) : (
                    eligibleAuditors.map((aud) => (
                      <option key={aud.username} value={aud.username}>
                        {aud.display_name} ({aud.username})
                      </option>
                    ))
                  )}
                </Select>
              </Field>
              <Field label="Frequency" className="lg:col-span-3">
                <Select
                  value={newFreq}
                  onChange={(e) => setNewFreq(e.target.value as typeof newFreq)}
                >
                  <option value="Shift-Wise">Shift-Wise</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Bi-Weekly">Bi-Weekly</option>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
              <Field label="Start date" className="lg:col-span-3">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Field>
              <Field label="Shift" className="lg:col-span-2">
                {newFreq === 'Shift-Wise' ? (
                  <Input type="text" value="All shifts" disabled aria-label="Shift" />
                ) : (
                  <Select
                    value={newShift}
                    onChange={(e) => setNewShift(e.target.value as ShiftCode)}
                  >
                    <option value="A">Shift A</option>
                    <option value="B">Shift B</option>
                    <option value="C">Shift C</option>
                  </Select>
                )}
              </Field>
              <Field label="Due time" className="lg:col-span-3">
                <Input
                  type="time"
                  value={newDueTime}
                  onChange={(e) => setNewDueTime(e.target.value)}
                />
              </Field>
              <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={saving} disabled={saving || !newAuditorUsername}>
                  {saving ? 'Saving...' : 'Save schedule'}
                </Button>
              </div>
            </div>
          </form>
        )}

        <div className="max-h-[380px] overflow-y-auto">
          <Table className="border-0 rounded-none">
            <thead>
              <tr>
                <Th>Schedule</Th>
                <Th>Sub-line</Th>
                <Th>Auditor</Th>
                <Th>Frequency</Th>
                <Th>Due date &amp; shift</Th>
                <Th>Status</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {filteredOccurrences.length === 0 ? (
                <TableEmpty colSpan={7}>
                  <span className="text-xs text-ink-muted">No schedule occurrences found.</span>
                </TableEmpty>
              ) : (
                filteredOccurrences.map((occ) => (
                  <Tr key={occ.id}>
                    <Td className="font-semibold tabular-nums">{occ.schedule_code}</Td>
                    <Td>{occ.sub_line} ({occ.zone})</Td>
                    <Td>{occ.auditor_display_name}</Td>
                    <Td>{occ.frequency}</Td>
                    <Td className="tabular-nums">
                      {occ.due_date} · Shift {occ.shift} · {occ.due_time.slice(0, 5)}
                    </Td>
                    <Td><StatusBadge status={occ.status} /></Td>
                    <Td className="text-right">
                      {occ.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-ok-ink">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> Done
                        </span>
                      ) : isAuditor && occ.auditor_username === user.username ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          icon={ClipboardCheck}
                          disabled={occ.status === 'UPCOMING'}
                          onClick={() => onStartPlannedAudit(occ)}
                        >
                          {occ.status === 'UPCOMING' ? `Scheduled (${occ.due_date})` : 'Start planned audit'}
                        </Button>
                      ) : (
                        <span className="text-xs text-ink-muted">Assigned to {occ.auditor_username}</span>
                      )}
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-sunken/50">
          <h3 className="text-sm font-semibold text-ink">Repeating audit schedules ({schedules.length})</h3>
        </div>
        <Table className="border-0 rounded-none">
          <thead>
            <tr>
              <Th>Code</Th>
              <Th>Zone / Sub-line</Th>
              <Th>Auditor</Th>
              <Th>Frequency</Th>
              <Th>Shift / Due</Th>
              <Th numeric>MTD completed</Th>
              <Th>Active</Th>
              {isCoordinator && <Th className="text-right">Manage</Th>}
            </tr>
          </thead>
          <tbody>
            {schedules.map((s) => {
              const rowEligible = isCoordinator
                ? getEligibleAuditors(assignments, s.zone, s.sub_line, s.frequency, s.shift)
                : [];
              const isEditingThis = reassignRow?.id === s.id;
              return (
                <Tr key={s.id}>
                  <Td className="font-semibold tabular-nums">{s.code}</Td>
                  <Td>{s.sub_line} ({s.zone})</Td>
                  <Td>
                    {isEditingThis ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Select
                          value={reassignRow.username}
                          onChange={(e) => setReassignRow({ id: s.id, username: e.target.value })}
                          className="w-auto min-w-[160px]"
                        >
                          {rowEligible.length === 0 ? (
                            <option value="">No valid auditor</option>
                          ) : (
                            rowEligible.map((aud) => (
                              <option key={aud.username} value={aud.username}>
                                {aud.display_name} ({aud.username})
                              </option>
                            ))
                          )}
                        </Select>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          disabled={!reassignRow.username}
                          onClick={() => handleSaveReassign(s, reassignRow.username)}
                        >
                          Save
                        </Button>
                        <Button type="button" size="sm" variant="secondary" onClick={() => setReassignRow(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      s.auditor_display_name
                    )}
                  </Td>
                  <Td>{s.frequency}</Td>
                  <Td className="tabular-nums">Shift {s.shift} · {s.due_time.slice(0, 5)}</Td>
                  <Td numeric>
                    {s.completed_count_this_month} / {s.planned_count_this_month}
                  </Td>
                  <Td>{s.active ? 'Active' : 'Inactive'}</Td>
                  {isCoordinator && (
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            setReassignRow({
                              id: s.id,
                              username:
                                rowEligible.find((a) => a.username === s.auditor_username)?.username ||
                                rowEligible[0]?.username ||
                                '',
                            })
                          }
                        >
                          Reassign
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          icon={CalendarClock}
                          onClick={() => handleToggleSchedule(s)}
                        >
                          {s.active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </Td>
                  )}
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </div>
  );
};
