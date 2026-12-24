import { DAILY_MD_MF_CHOICES, DAILY_MD_PLANT_WIDE_ROLES, DAILY_MD_SHIFT_CHOICES, DAILY_MD_SHIFT_SCOPED_ROLES } from '../../lib/dailyMdRbac';
import { Button, Field } from '../../ui';

interface SuperAdminDailyMdScopeFieldsProps {
  role: string;
  mfValue: string;
  shiftValue: string;
  onChangeMf: (nextMf: string) => void;
  onChangeShift: (nextShift: string) => void;
  disabled?: boolean;
}

function parseMfSelection(raw: string): string[] {
  const valid = new Set(DAILY_MD_MF_CHOICES.map((c) => c.id));
  const picked = String(raw || '')
    .split(',')
    .map((s) => {
      const up = s.trim().toUpperCase();
      if (up === 'MACHINING' || up === 'MC' || up === 'M/C') return 'M/C';
      return up;
    })
    .filter((s): s is 'MF1' | 'MF2' | 'MF3' | 'M/C' => valid.has(s as any));
  return picked.length ? Array.from(new Set(picked)) : ['MF1'];
}

function parseShiftSelection(raw: string): string[] {
  const parts = String(raw || 'ALL')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => s === 'A' || s === 'B' || s === 'C' || s === 'ALL');
  if (!parts.length || parts.includes('ALL') || parts.length === 3) return ['ALL'];
  return Array.from(new Set(parts));
}

export function SuperAdminDailyMdScopeFields({
  role,
  mfValue,
  shiftValue,
  onChangeMf,
  onChangeShift,
  disabled = false,
}: SuperAdminDailyMdScopeFieldsProps) {
  const cleanRole = String(role || 'none').toLowerCase();
  const isPlantWide = DAILY_MD_PLANT_WIDE_ROLES.has(cleanRole);
  const isShiftScoped = DAILY_MD_SHIFT_SCOPED_ROLES.has(cleanRole);

  if (cleanRole === 'none') {
    return null;
  }

  if (isPlantWide) {
    return (
      <Field label="Daily MD scope" hint="Plant-wide roles automatically access all Mini-Factories and all shifts.">
        <div className="flex flex-wrap gap-1.5">
          <Button type="button" size="sm" variant="secondary" disabled>
            All Mini-Factories · All shifts
          </Button>
        </div>
      </Field>
    );
  }

  const selectedMfs = parseMfSelection(mfValue);
  const selectedShifts = parseShiftSelection(shiftValue);
  const isAllShifts = selectedShifts.includes('ALL');

  const toggleMf = (mfId: string) => {
    if (disabled) return;
    const next = selectedMfs.includes(mfId)
      ? selectedMfs.filter((x) => x !== mfId)
      : [...selectedMfs, mfId];
    onChangeMf(next.length ? next.join(',') : mfId);
  };

  const toggleShift = (shiftId: string) => {
    if (disabled) return;
    if (shiftId === 'ALL') {
      onChangeShift('ALL');
      return;
    }
    const base = isAllShifts ? [] : selectedShifts;
    const next = base.includes(shiftId)
      ? base.filter((x) => x !== shiftId)
      : [...base, shiftId];
    if (!next.length) {
      onChangeShift('ALL');
    } else if (next.length === 3) {
      onChangeShift('ALL');
    } else {
      onChangeShift(next.join(','));
    }
  };

  return (
    <div className="space-y-3">
      <Field
        label="Assigned Mini-Factory scope"
        hint="Select one or more Mini-Factories for this role."
      >
        <div className="flex flex-wrap gap-1.5">
          {DAILY_MD_MF_CHOICES.map((mf) => {
            const active = selectedMfs.includes(mf.id);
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
        </div>
      </Field>

      {isShiftScoped && (
        <Field
          label="Assigned shift scope"
          hint="Select Shift A, B, C, multiple shifts, or All shifts within the assigned Mini-Factory."
        >
          <div className="flex flex-wrap gap-1.5">
            {DAILY_MD_SHIFT_CHOICES.map((sh) => {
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
      )}
    </div>
  );
}
