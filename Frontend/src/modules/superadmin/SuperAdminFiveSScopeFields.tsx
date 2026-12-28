import { Button, Field } from '../../ui';

interface SuperAdminFiveSScopeFieldsProps {
  role: string;
  mfValue: string;
  shiftValue: string;
  onChangeMf: (nextMf: string) => void;
  onChangeShift: (nextShift: string) => void;
  disabled?: boolean;
}

export const FIVES_MF_CHOICES: Array<{ id: 'MF1' | 'MF2' | 'MF3' | 'M/C'; label: string }> = [
  { id: 'MF1', label: 'MF1 - Pumps' },
  { id: 'MF2', label: 'MF2 - EGR/Cooler' },
  { id: 'MF3', label: 'MF3 - ETB (ESD)' },
  { id: 'M/C', label: 'M/C - Machining' },
];

export const FIVES_SHIFT_CHOICES: Array<{ id: 'A' | 'B' | 'C'; label: string }> = [
  { id: 'A', label: 'Shift A' },
  { id: 'B', label: 'Shift B' },
  { id: 'C', label: 'Shift C' },
];

const FIVES_PLANT_WIDE_ROLES = new Set(['coordinator', 'plant_head']);
const FIVES_SHIFT_SCOPED_ROLES = new Set(['shift_supervisor', 'team_leader', 'auditor']);

export function normalizeFiveSMfToken(raw: string): string {
  const up = raw.trim().toUpperCase();
  if (up === 'MACHINING' || up === 'MC' || up === 'M/C') return 'M/C';
  return up;
}

export function parseFiveSMfSelection(raw: string, allowAll: boolean, fallbackMf = 'MF1'): string[] {
  const parts = String(raw || '')
    .split(',')
    .map(normalizeFiveSMfToken)
    .filter(Boolean);
  if (allowAll && parts.includes('ALL')) return ['ALL'];
  const valid = new Set(FIVES_MF_CHOICES.map((c) => c.id));
  const picked = parts.filter((s) => valid.has(s as 'MF1' | 'MF2' | 'MF3' | 'M/C'));
  if (picked.length) return Array.from(new Set(picked));
  const fb = normalizeFiveSMfToken(fallbackMf);
  return valid.has(fb as 'MF1' | 'MF2' | 'MF3' | 'M/C') ? [fb] : ['MF1'];
}

export function parseFiveSShiftSelection(raw: string): string[] {
  const unique = Array.from(
    new Set(
      String(raw || 'ALL')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .map((s) => (s.startsWith('SHIFT ') ? s.slice(6).trim() : s))
        .filter((s) => s === 'A' || s === 'B' || s === 'C' || s === 'ALL')
    )
  );
  if (!unique.length || unique.includes('ALL') || unique.length === 3) return ['ALL'];
  return unique;
}

export function applyFiveSRoleScopeDefaults(
  nextRole: string,
  currentMf: string,
  currentShift: string,
  userDefaultMf = 'MF1',
  prevRole = 'none'
): { mf: string; shift: string } {
  const role = String(nextRole || 'none').toLowerCase().trim();
  if (FIVES_PLANT_WIDE_ROLES.has(role)) {
    return { mf: 'ALL', shift: 'ALL' };
  }
  const allowAllMf = role === 'auditor';
  const mf = parseFiveSMfSelection(currentMf, allowAllMf, userDefaultMf).join(',');
  if (role === 'mf_manager' || role === 'none') {
    return { mf, shift: 'ALL' };
  }
  if (role === 'auditor' && prevRole === 'none' && !String(currentShift || '').trim()) {
    return { mf, shift: 'ALL' };
  }
  const shift = parseFiveSShiftSelection(currentShift || (role === 'auditor' ? 'ALL' : 'A')).join(',');
  return { mf, shift };
}

export function SuperAdminFiveSScopeFields({
  role,
  mfValue,
  shiftValue,
  onChangeMf,
  onChangeShift,
  disabled = false,
}: SuperAdminFiveSScopeFieldsProps) {
  const cleanRole = String(role || 'none').toLowerCase();
  if (cleanRole === 'none') return null;

  if (FIVES_PLANT_WIDE_ROLES.has(cleanRole)) {
    return (
      <Field
        label="5S Central scope"
        hint="5S Coordinator and Plant Head automatically cover all Mini-Factories and all shifts."
      >
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="secondary" disabled>
            All Mini-Factories (MF1, MF2, MF3, M/C) · All shifts (A, B, C)
          </Button>
        </div>
      </Field>
    );
  }

  const allowAllMf = cleanRole === 'auditor';
  const selectedMfs = parseFiveSMfSelection(mfValue, allowAllMf);
  const isAllMfs = allowAllMf && selectedMfs.includes('ALL');
  const isShiftScoped = FIVES_SHIFT_SCOPED_ROLES.has(cleanRole);
  const selectedShifts = parseFiveSShiftSelection(shiftValue);
  const isAllShifts = selectedShifts.includes('ALL');

  const toggleMf = (mfId: string) => {
    if (disabled) return;
    if (mfId === 'ALL' && allowAllMf) {
      onChangeMf('ALL');
      return;
    }
    const base = isAllMfs ? [] : selectedMfs;
    const next = base.includes(mfId) ? base.filter((x) => x !== mfId) : [...base, mfId];
    onChangeMf(next.length ? next.join(',') : mfId);
  };

  const toggleShift = (shiftId: string) => {
    if (disabled) return;
    if (shiftId === 'ALL') {
      onChangeShift('ALL');
      return;
    }
    const base = isAllShifts ? [] : selectedShifts;
    const next = base.includes(shiftId) ? base.filter((x) => x !== shiftId) : [...base, shiftId];
    if (!next.length || next.length === 3) {
      onChangeShift('ALL');
    } else {
      onChangeShift(next.join(','));
    }
  };

  return (
    <div className="space-y-3">
      <Field
        label="Assigned 5S factory scope"
        hint={
          allowAllMf
            ? 'Select one or more Mini-Factories, or grant Plant-wide Auditor access across all factories.'
            : 'Select one or more Mini-Factories for this 5S role.'
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {FIVES_MF_CHOICES.map((mf) => {
            const active = !isAllMfs && selectedMfs.includes(mf.id);
            return (
              <Button
                key={mf.id}
                type="button"
                size="sm"
                variant={active ? 'primary' : 'secondary'}
                disabled={disabled}
                onClick={() => toggleMf(mf.id)}
              >
                {mf.label}
              </Button>
            );
          })}
          {allowAllMf && (
            <Button
              type="button"
              size="sm"
              variant={isAllMfs ? 'primary' : 'secondary'}
              disabled={disabled}
              onClick={() => toggleMf('ALL')}
            >
              All factories
            </Button>
          )}
        </div>
      </Field>

      {isShiftScoped ? (
        <Field
          label="Assigned 5S shift scope"
          hint="Select Shift A, B, C, multiple shifts, or All shifts."
        >
          <div className="flex flex-wrap gap-1.5">
            {FIVES_SHIFT_CHOICES.map((sh) => {
              const active = !isAllShifts && selectedShifts.includes(sh.id);
              return (
                <Button
                  key={sh.id}
                  type="button"
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  disabled={disabled}
                  onClick={() => toggleShift(sh.id)}
                >
                  {sh.label}
                </Button>
              );
            })}
            <Button
              type="button"
              size="sm"
              variant={isAllShifts ? 'primary' : 'secondary'}
              disabled={disabled}
              onClick={() => toggleShift('ALL')}
            >
              All shifts
            </Button>
          </div>
        </Field>
      ) : (
        <Field
          label="Assigned 5S shift scope"
          hint="MF Manager supervises all shifts within their assigned Mini-Factory."
        >
          <Button type="button" size="sm" variant="secondary" disabled>
            All shifts (A, B, C)
          </Button>
        </Field>
      )}
    </div>
  );
}
