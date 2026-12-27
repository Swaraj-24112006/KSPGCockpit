import React from 'react';
import { ClipboardCheck, Zap } from 'lucide-react';
import { Banner, Button, Card, Field, Select } from '../../../ui';
import type {
  AuditTiming,
  AuditType,
  OccurrenceItem,
  ResolvedPeople,
  ShiftCode,
  ZoneCode,
  ZoneItem,
} from '../types';
import type { FiveSUserContext } from '../utils/fiveSAuth';

interface AuditHeaderCardProps {
  user: FiveSUserContext;
  zones: ZoneItem[];
  zone: ZoneItem;
  entryMode: 'FULL_AUDIT' | 'QUICK_SPOT';
  auditType: AuditType;
  canSubmitPlanned: boolean;
  selectedOccId: number | '';
  myDueOccurrences: OccurrenceItem[];
  zoneCode: ZoneCode;
  subLineCode: string;
  shift: ShiftCode;
  allowedShifts?: ShiftCode[];
  timing: AuditTiming;
  people: ResolvedPeople | null;
  peopleError: string | null;
  onChangeEntryMode: (mode: 'FULL_AUDIT' | 'QUICK_SPOT') => void;
  onChangeAuditType: (t: AuditType) => void;
  onSelectOccurrence: (idStr: string) => void;
  onChangeZone: (code: ZoneCode) => void;
  onChangeSubLine: (code: string) => void;
  onChangeShift: (shift: ShiftCode) => void;
  onChangeTiming: (timing: AuditTiming) => void;
}

export const AuditHeaderCard: React.FC<AuditHeaderCardProps> = ({
  user,
  zones,
  zone,
  entryMode,
  auditType,
  canSubmitPlanned,
  selectedOccId,
  myDueOccurrences,
  zoneCode,
  subLineCode,
  shift,
  allowedShifts = ['A', 'B', 'C'],
  timing,
  people,
  peopleError,
  onChangeEntryMode,
  onChangeAuditType,
  onSelectOccurrence,
  onChangeZone,
  onChangeSubLine,
  onChangeShift,
  onChangeTiming,
}) => {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">5S Audit &amp; quick spot submission</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            icon={ClipboardCheck}
            variant={entryMode === 'FULL_AUDIT' ? 'primary' : 'secondary'}
            onClick={() => onChangeEntryMode('FULL_AUDIT')}
          >
            Full 11-question audit
          </Button>
          <Button
            type="button"
            size="sm"
            icon={Zap}
            variant={entryMode === 'QUICK_SPOT' ? 'primary' : 'secondary'}
            onClick={() => onChangeEntryMode('QUICK_SPOT')}
          >
            Quick random ticket
          </Button>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {entryMode === 'FULL_AUDIT' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink">Audit type</span>
            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                size="sm"
                disabled={!canSubmitPlanned}
                variant={auditType === 'PLANNED' ? 'primary' : 'secondary'}
                onClick={() => onChangeAuditType('PLANNED')}
              >
                Planned
              </Button>
              <Button
                type="button"
                size="sm"
                variant={auditType === 'RANDOM' ? 'primary' : 'secondary'}
                onClick={() => onChangeAuditType('RANDOM')}
              >
                Random
              </Button>
            </div>
          </div>
        )}

        <Field label="Zone">
          <Select
            value={zoneCode}
            onChange={(e) => onChangeZone(e.target.value as ZoneCode)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
          >
            {zones.map((z) => (
              <option key={z.code} value={z.code}>
                {z.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Sub-line">
          <Select
            value={subLineCode}
            onChange={(e) => onChangeSubLine(e.target.value)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
          >
            {zone.sub_lines.map((sl) => (
              <option key={sl.code} value={sl.code}>
                {sl.code} — {sl.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Shift">
          <Select
            value={shift}
            onChange={(e) => onChangeShift(e.target.value as ShiftCode)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
          >
            <option value="A" disabled={!allowedShifts.includes('A')}>Shift A (06:00-14:30)</option>
            <option value="B" disabled={!allowedShifts.includes('B')}>Shift B (14:30-22:30)</option>
            <option value="C" disabled={!allowedShifts.includes('C')}>Shift C (22:30-06:00)</option>
          </Select>
        </Field>

        {entryMode === 'FULL_AUDIT' && (
          <Field label="Timing">
            <Select
              value={timing}
              onChange={(e) => onChangeTiming(e.target.value as AuditTiming)}
            >
              <option value="Shift-Start">Shift-Start</option>
              <option value="Shift-End">Shift-End</option>
              <option value="Mid-Shift Spot">Mid-Shift Spot</option>
            </Select>
          </Field>
        )}
      </div>

      {entryMode === 'FULL_AUDIT' && auditType === 'PLANNED' && (
        <div className="px-4 pb-3">
          <Field label="Assigned due occurrence">
            <Select
              value={selectedOccId}
              onChange={(e) => onSelectOccurrence(e.target.value)}
            >
              <option value="">Select an open scheduled occurrence...</option>
              {myDueOccurrences.map((occ) => (
                <option key={occ.id} value={occ.id} disabled={occ.status === 'UPCOMING'}>
                  {occ.schedule_code} · {occ.sub_line} · Shift {occ.shift} · {occ.due_date} ({occ.status})
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      <div className="mx-4 mb-4">
        {people ? (
          <div className="px-3 py-2 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="px-2 py-0.5 rounded-sm bg-brand-tint text-brand-ink">
              1. {entryMode === 'FULL_AUDIT' && auditType === 'PLANNED' ? 'Auditor' : 'Initiator'}: {user.display_name}
            </span>
            <span className="text-ink-muted">-&gt;</span>
            <span className="px-2 py-0.5 rounded-sm bg-warn-tint text-warn-ink">
              2. MF Sh-{shift} TL: {people.team_leader.display_name}
            </span>
            <span className="text-ink-muted">-&gt;</span>
            <span className="px-2 py-0.5 rounded-sm bg-ok-tint text-ok-ink">
              3. Shift {shift} Verifier: {people.shift_supervisor.display_name}
            </span>
            <span className="text-ink-muted">-&gt;</span>
            <span className="px-2 py-0.5 rounded-sm bg-danger-tint text-danger-ink">
              4. Escalation: {people.mf_manager.display_name} &amp; {people.coordinator.display_name}
            </span>
          </div>
        ) : (
          <Banner tone="danger">
            {peopleError || 'Resolving zone owners...'}
          </Banner>
        )}
      </div>
    </Card>
  );
};
