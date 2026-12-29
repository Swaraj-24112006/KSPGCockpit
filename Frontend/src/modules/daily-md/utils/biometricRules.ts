export type BiometricSourceType = 'DIRECT' | 'CONTRACT';
export type BiometricStatus = 'PRESENT' | 'OD' | 'ABSENT' | 'LEAVE' | 'WO' | 'SCHEDULED';
export type ShiftBucket = 'A' | 'B' | 'C' | 'NONE';

export const NET_HRS_12H_MINS = 630; // 10h 30m threshold to classify extended 8h punches as 12h (1.5 eq)
export const STANDARD_MFS = ['MF1', 'MF2', 'MF3', 'Machining'] as const;

export interface LineManagerMapEntry {
  line_manager_key: string;
  line_manager_name: string;
  mapped_mf: string; // 'MF1' | 'MF2' | 'MF3' | 'Machining'
  updated_by?: string;
  updated_at?: string;
}

export interface RawBiometricRow {
  sr_no?: string;
  emp_no: string;
  name: string;
  attendance_date: string; // YYYY-MM-DD
  joined_on?: string;
  last_working_day?: string;
  category?: string;
  location?: string;
  location_code?: string;
  location_description?: string;
  contractor_code?: string;
  contractor_name?: string;
  contract_type?: string;
  contract_ref_no?: string;
  skill_type?: string;
  skill_level?: string;
  core_non_core?: string;
  mfg_operation?: string;
  division?: string;
  work_station?: string;
  cost_code?: string;
  cost_centre?: string;
  business_area?: string;
  grade?: string;
  designation?: string;
  line_manager?: string;
  department?: string;
  sub_category_code?: string;
  daily_report?: string;
  monthly_report?: string;
  linewise_report?: string;
  userdefined_10?: string;
  nature_of_work?: string;
  shift_code?: string;
  shift_name?: string;
  in_time?: string; // HH:MM
  out_time?: string; // HH:MM
  meal_in?: string;
  meal_out?: string;
  break_mins?: number;
  net_mins?: number;
  late_in_mins?: number;
  early_out_mins?: number;
  meal_late_in_mins?: number;
  meal_early_out_mins?: number;
  overtime_mins?: number;
  short_mins?: number;
  comp_off?: string;
  lv_day?: string;
  od_day?: string;
  is_regularized?: string;
  punch_source?: string;
  remark?: string;
}

export interface NormalizedBiometricRecord {
  record_key: string; // source_type::emp_no::attendance_date
  source_type: BiometricSourceType;
  emp_no: string;
  name: string;
  attendance_date: string;
  joined_on: string;
  last_working_day: string;
  category: string;
  location: string;
  location_code: string;
  location_description: string;
  contractor_code: string;
  contractor_name: string;
  contract_type: string;
  contract_ref_no: string;
  skill_type: string;
  skill_level: string;
  core_non_core: string;
  mfg_operation: string;
  division: string;
  work_station: string;
  cost_code: string;
  cost_centre: string;
  mapped_mf: string;
  business_area: string;
  grade: string;
  designation: string;
  line_manager: string;
  department: string;
  sub_category_code: string;
  daily_report: string;
  monthly_report: string;
  linewise_report: string;
  userdefined_10: string;
  nature_of_work: string;
  shift_code: string;
  shift_name: string;
  in_time: string;
  out_time: string;
  meal_in: string;
  meal_out: string;
  break_mins: number;
  net_mins: number;
  late_in_mins: number;
  early_out_mins: number;
  meal_late_in_mins: number;
  meal_early_out_mins: number;
  overtime_mins: number;
  short_mins: number;
  comp_off: string;
  lv_day: string;
  od_day: string;
  is_regularized: string;
  punch_source: string;
  remark: string;
  is_blue_collar: 0 | 1;
  exclusion_reason: string;
  attendance_status: BiometricStatus;
  primary_shift: ShiftBucket;
  is_12h_shift: 0 | 1;
  shift_equivalent: number; // 0 | 1 | 1.5
  eq_shift_a: number;
  eq_shift_b: number;
  eq_shift_c: number;
}

export function normalizeHeaderKey(h: unknown): string {
  return String(h ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

export function normalizeLineManagerKey(name: unknown): string {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function resolveLineManagerMf(
  lineManager: string,
  map?: LineManagerMapEntry[] | Record<string, string>
): string {
  const raw = String(lineManager || '').trim();
  if (!raw || !map) return '';

  const entries: Array<{ key: string; name: string; mf: string }> = Array.isArray(map)
    ? map
        .filter((e) => e && e.mapped_mf)
        .map((e) => ({
          key: normalizeLineManagerKey(e.line_manager_key || e.line_manager_name),
          name: normalizeLineManagerKey(e.line_manager_name || e.line_manager_key),
          mf: String(e.mapped_mf).trim(),
        }))
    : Object.entries(map)
        .filter(([, mf]) => Boolean(mf))
        .map(([k, mf]) => ({
          key: normalizeLineManagerKey(k),
          name: normalizeLineManagerKey(k),
          mf: String(mf).trim(),
        }));

  if (!entries.length) return '';

  const target = normalizeLineManagerKey(raw);
  // 1. Exact normalized match
  const exact = entries.find((e) => e.key === target || e.name === target);
  if (exact) return exact.mf;

  // 2. Match employee-code prefix before "-" (e.g. "6107-Ramesh Savant" -> "6107")
  const codeMatch = target.match(/^([a-z0-9]+)\s*[-–]/);
  if (codeMatch && codeMatch[1].length >= 2) {
    const code = codeMatch[1];
    const byCode = entries.find((e) => {
      const eCode = (e.name || e.key).match(/^([a-z0-9]+)\s*[-–]/);
      return (eCode && eCode[1] === code) || e.key === code;
    });
    if (byCode) return byCode.mf;
  }

  // 3. Name-part containment (ignoring prefix digits)
  const strippedTarget = target.replace(/^[a-z0-9]+\s*[-–]\s*/, '').trim();
  if (strippedTarget.length >= 4) {
    const byName = entries.find((e) => {
      const strippedEntry = (e.name || e.key).replace(/^[a-z0-9]+\s*[-–]\s*/, '').trim();
      return (
        strippedEntry.length >= 4 &&
        (strippedEntry === strippedTarget ||
          strippedEntry.includes(strippedTarget) ||
          strippedTarget.includes(strippedEntry))
      );
    });
    if (byName) return byName.mf;
  }

  return '';
}

const EXCEL_EPOCH_UTC = Date.UTC(1899, 11, 30);

export function parseBiometricDate(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && Number.isFinite(val) && val > 20000 && val < 80000) {
    const dt = new Date(EXCEL_EPOCH_UTC + Math.round(val) * 86400000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  if (!s) return '';
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    const p1 = Number(dmy[1]);
    const p2 = Number(dmy[2]);
    // Standard Indian biometric exports use DD-MM-YYYY
    const day = p1 <= 12 && p2 > 12 ? p2 : p1;
    const month = p1 <= 12 && p2 > 12 ? p1 : p2;
    return `${dmy[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
  const monMap: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };
  const dMonY = s.match(/^(\d{1,2})[-\s/]([A-Za-z]{3})[A-Za-z]*[-\s/](\d{2,4})/);
  if (dMonY) {
    const m = monMap[dMonY[2].toLowerCase()];
    if (m) {
      const yr = dMonY[3].length === 2 ? `20${dMonY[3]}` : dMonY[3];
      return `${yr}-${m}-${dMonY[1].padStart(2, '0')}`;
    }
  }
  return '';
}

export function parseTimeToMinutes(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.getUTCHours() * 60 + val.getUTCMinutes();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    if (val < 0) return null;
    if (val === 0) return 0;
    // Excel fractional day (e.g. 0.5 -> 12:00, 1.0 -> 24:00)
    if (val < 5) {
      return Math.round(val * 1440);
    }
    return null;
  }
  const s = String(val).trim();
  if (!s || s === '-' || s === '--') return null;
  const hm = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([APap][Mm]))?$/);
  if (hm) {
    let h = Number(hm[1]);
    const m = Number(hm[2]);
    const ampm = hm[4]?.toLowerCase();
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    if (m >= 0 && m < 60 && h >= 0) {
      return h * 60 + m;
    }
  }
  return null;
}

export function formatMinutesAsHHMM(mins: number | null | undefined): string {
  if (mins === null || mins === undefined || !Number.isFinite(mins) || mins < 0) return '';
  const total = Math.round(mins);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseDurationMinutes(val: unknown): number {
  const m = parseTimeToMinutes(val);
  if (m !== null) return m;
  if (typeof val === 'number' && Number.isFinite(val) && val > 0 && val <= 48) {
    return Math.round(val * 60);
  }
  return 0;
}

export function mapCostCentreToMf(costCentre: string, fallbackText = ''): string {
  const raw = String(costCentre || '').trim();
  const up = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^(MF1|M1|MINIFACTORY1)$/.test(up) || up.startsWith('MF1')) return 'MF1';
  if (/^(MF2|M2|MINIFACTORY2)$/.test(up) || up.startsWith('MF2')) return 'MF2';
  if (/^(MF3|M3|MINIFACTORY3)$/.test(up) || up.startsWith('MF3')) return 'MF3';
  if (up.includes('MACHINING') || up.includes('CNC') || /^(MC|M\/C)$/.test(up)) return 'Machining';

  if (fallbackText) {
    const fUp = String(fallbackText).toUpperCase();
    if (/\bMF[-_\s]?1\b|\bMINI\s*FACTORY\s*1\b/.test(fUp)) return 'MF1';
    if (/\bMF[-_\s]?2\b|\bMINI\s*FACTORY\s*2\b/.test(fUp)) return 'MF2';
    if (/\bMF[-_\s]?3\b|\bMINI\s*FACTORY\s*3\b/.test(fUp)) return 'MF3';
    if (/\bMACHINING\b/.test(fUp)) return 'Machining';
  }
  return '';
}

function isTruthyFlag(val: string | undefined): boolean {
  const s = String(val ?? '').trim().toLowerCase();
  if (!s || s === '0' || s === '0.0' || s === 'no' || s === 'n' || s === 'false' || s === '-' || s === '--') return false;
  return true;
}

export function classifyBlueCollar(
  row: Pick<RawBiometricRow, 'category' | 'department' | 'designation' | 'grade' | 'nature_of_work' | 'sub_category_code' | 'daily_report' | 'skill_type' | 'mfg_operation'>,
  mappedMf: string,
  sourceType: BiometricSourceType,
  unmappedReason?: string
): { isBlueCollar: 0 | 1; reason: string } {
  if (!mappedMf) {
    return {
      isBlueCollar: 0,
      reason: unmappedReason || (sourceType === 'DIRECT' ? 'Unmapped Line Manager' : 'Unmapped Cost Centre'),
    };
  }
  const cat = String(row.category || '').trim().toLowerCase();
  const dept = String(row.department || '').trim().toLowerCase();
  const desig = String(row.designation || '').trim().toLowerCase();
  const grade = String(row.grade || '').trim().toLowerCase();
  const dailyRep = String(row.daily_report || '').trim().toLowerCase();
  const subCat = String(row.sub_category_code || '').trim().toLowerCase();
  const nature = String(row.nature_of_work || '').trim().toLowerCase();
  const skill = String(row.skill_type || '').trim().toLowerCase();
  const mfgOp = String(row.mfg_operation || '').trim().toLowerCase();
  const combinedRole = `${desig} ${grade} ${dailyRep} ${subCat} ${nature} ${skill} ${mfgOp}`;

  if (/\b(indirect|staff|management|white[\s-]*collar)\b/.test(cat)) {
    return { isBlueCollar: 0, reason: `Category: ${row.category || 'Indirect'}` };
  }

  if (/\b(hr|human resource|finance|accounts|purchase|supply chain|sales|marketing|it\b|information tech|admin|administration|security|canteen|legal)\b/.test(dept)) {
    return { isBlueCollar: 0, reason: `Non-production dept: ${row.department}` };
  }

  const hasShopFloorSignal = /\b(trainee|operating\s+engineer|operator|technician|helper|fitter|welder|assembler|machinist|worker|contract|casual|apprentice|diploma\s+trainee|det\b|iti\b|toe\b|blue[\s-]*collar|skilled|semi[\s-]*skilled|unskilled|production|assembly|machining)\b/.test(combinedRole);
  const hasWhiteCollarSignal = /\b(manager|gm\b|agm\b|dgm\b|vp\b|director|plant\s*head|executive|officer|clerk|accountant|buyer|planner|coordinator|analyst|engineer)\b/.test(`${desig} ${grade}`);

  if (hasWhiteCollarSignal && !hasShopFloorSignal) {
    return { isBlueCollar: 0, reason: `White-collar role: ${row.designation || row.grade}` };
  }

  if (sourceType === 'DIRECT' && cat && !/\b(direct|contract|casual|trainee|worker|operator)\b/.test(cat)) {
    return { isBlueCollar: 0, reason: `Category: ${row.category}` };
  }

  return { isBlueCollar: 1, reason: 'Included' };
}

export function classifyAttendanceStatus(row: Pick<RawBiometricRow, 'shift_code' | 'remark' | 'lv_day' | 'od_day' | 'comp_off' | 'in_time' | 'out_time' | 'net_mins' | 'is_regularized'>): BiometricStatus {
  const shiftCode = String(row.shift_code || '').trim().toUpperCase();
  const remark = String(row.remark || '').trim().toLowerCase();

  if (shiftCode === 'WO' || /\bday\s*off\b|\bweek(?:ly)?\s*off\b/.test(remark)) {
    return 'WO';
  }
  if (remark.includes('scheduled')) {
    return 'SCHEDULED';
  }
  // Confirmed rule: LV Day counts as Absent in Absenteeism % (stored distinctly as LEAVE for visibility)
  if (isTruthyFlag(row.lv_day) || /\bleave\b|\b(cl|sl|pl|el|lwp|ml)\b/.test(remark)) {
    return 'LEAVE';
  }
  if (isTruthyFlag(row.od_day) || /\bon\s*duty\b|\bod\b/.test(remark)) {
    return 'OD';
  }
  const hasPunch = Boolean((row.in_time && row.in_time.trim()) || (row.out_time && row.out_time.trim()));
  const netMins = Number(row.net_mins || 0);
  if (remark.includes('absent') && !hasPunch && netMins <= 0) {
    return 'ABSENT';
  }
  if (hasPunch || netMins > 0 || isTruthyFlag(row.is_regularized)) {
    return 'PRESENT';
  }
  if (isTruthyFlag(row.comp_off) || remark.includes('comp off')) {
    return 'WO';
  }
  return 'ABSENT';
}

function intervalOverlap(start1: number, end1: number, start2: number, end2: number): number {
  return Math.max(0, Math.min(end1, end2) - Math.max(start1, start2));
}

function computePunchShiftOverlaps(inMins: number, outMins: number): { A: number; B: number; C: number } {
  let start = inMins;
  let end = outMins;
  if (end <= start) end += 1440;
  // Evaluate shift windows across two days to capture overnight spans cleanly
  const windows: Record<'A' | 'B' | 'C', Array<[number, number]>> = {
    A: [[450, 960], [1890, 2400]],     // 07:30 - 16:00
    B: [[960, 1470], [2400, 2910]],    // 16:00 - 00:30
    C: [[30, 450], [1470, 1890]],      // 00:30 - 07:30
  };
  const sumOverlap = (segs: Array<[number, number]>) =>
    segs.reduce((acc, [ws, we]) => acc + intervalOverlap(start, end, ws, we), 0);

  return {
    A: sumOverlap(windows.A),
    B: sumOverlap(windows.B),
    C: sumOverlap(windows.C),
  };
}

function defaultShiftFromCode(shiftCode: string): ShiftBucket {
  const c = String(shiftCode || '').trim().toUpperCase();
  if (c === 'A1' || c === 'F3' || c === 'F' || c === '1' || c === 'FIRST' || c === 'G' || c === 'GEN') return 'A';
  if (c === 'S3' || c === 'S' || c === '2' || c === 'SEC' || c === 'SECOND') return 'B';
  if (c === 'B1' || c === 'T3' || c === 'T' || c === '3' || c === '3RD' || c === 'THIRD') return 'C';
  return 'A';
}

export interface ShiftAllocation {
  primary_shift: ShiftBucket;
  is_12h_shift: 0 | 1;
  shift_equivalent: number;
  eq_shift_a: number;
  eq_shift_b: number;
  eq_shift_c: number;
}

export function computeShiftAllocation(
  status: BiometricStatus,
  shiftCodeRaw: string,
  inTime: string,
  outTime: string,
  netMins: number
): ShiftAllocation {
  const shiftCode = String(shiftCodeRaw || '').trim().toUpperCase();
  const codeDefault = defaultShiftFromCode(shiftCode);

  if (status !== 'PRESENT' && status !== 'OD') {
    return {
      primary_shift: shiftCode === 'WO' ? 'NONE' : codeDefault,
      is_12h_shift: 0,
      shift_equivalent: 0,
      eq_shift_a: 0,
      eq_shift_b: 0,
      eq_shift_c: 0,
    };
  }

  // Explicit 12-hour shift codes A1 & B1
  if (shiftCode === 'A1') {
    return { primary_shift: 'A', is_12h_shift: 1, shift_equivalent: 1.5, eq_shift_a: 1.0, eq_shift_b: 0.5, eq_shift_c: 0 };
  }
  if (shiftCode === 'B1') {
    return { primary_shift: 'C', is_12h_shift: 1, shift_equivalent: 1.5, eq_shift_a: 0, eq_shift_b: 0.5, eq_shift_c: 1.0 };
  }

  const inM = parseTimeToMinutes(inTime);
  const outM = parseTimeToMinutes(outTime);
  const isExtended12h = netMins >= NET_HRS_12H_MINS;

  if (isExtended12h) {
    if (inM !== null && outM !== null) {
      const ov = computePunchShiftOverlaps(inM, outM);
      const ranked = (['A', 'B', 'C'] as const)
        .map((k) => ({ k, mins: ov[k], pref: k === codeDefault ? 1 : 0 }))
        .sort((x, y) => (y.mins - x.mins) || (y.pref - x.pref));
      const out = { A: 0, B: 0, C: 0 };
      out[ranked[0].k] = 1.0;
      if (ranked[1].mins >= 60) {
        out[ranked[1].k] = 0.5;
      } else {
        const adj: Record<'A' | 'B' | 'C', 'A' | 'B' | 'C'> = { A: 'B', B: 'C', C: 'B' };
        out[adj[ranked[0].k]] = 0.5;
      }
      return {
        primary_shift: ranked[0].k,
        is_12h_shift: 1,
        shift_equivalent: 1.5,
        eq_shift_a: out.A,
        eq_shift_b: out.B,
        eq_shift_c: out.C,
      };
    }
    if (codeDefault === 'A') {
      return { primary_shift: 'A', is_12h_shift: 1, shift_equivalent: 1.5, eq_shift_a: 1.0, eq_shift_b: 0.5, eq_shift_c: 0 };
    }
    if (codeDefault === 'B') {
      return { primary_shift: 'B', is_12h_shift: 1, shift_equivalent: 1.5, eq_shift_a: 0, eq_shift_b: 1.0, eq_shift_c: 0.5 };
    }
    return { primary_shift: 'C', is_12h_shift: 1, shift_equivalent: 1.5, eq_shift_a: 0, eq_shift_b: 0.5, eq_shift_c: 1.0 };
  }

  let bucket: 'A' | 'B' | 'C' = codeDefault === 'NONE' ? 'A' : codeDefault;
  if (inM !== null && outM !== null) {
    const ov = computePunchShiftOverlaps(inM, outM);
    const best = (['A', 'B', 'C'] as Array<'A' | 'B' | 'C'>).sort((x, y) => ov[y] - ov[x])[0];
    if (ov[best] >= 240 && ov[best] > ov[bucket] + 120) {
      bucket = best;
    }
  }
  return {
    primary_shift: bucket,
    is_12h_shift: 0,
    shift_equivalent: 1.0,
    eq_shift_a: bucket === 'A' ? 1.0 : 0,
    eq_shift_b: bucket === 'B' ? 1.0 : 0,
    eq_shift_c: bucket === 'C' ? 1.0 : 0,
  };
}

export function normalizeBiometricRow(
  raw: RawBiometricRow,
  sourceType: BiometricSourceType,
  lineManagerMap?: LineManagerMapEntry[] | Record<string, string>
): NormalizedBiometricRecord {
  const empNo = String(raw.emp_no || '').trim();
  const dateIso = String(raw.attendance_date || '').trim();
  const costCentre = String(raw.cost_centre || '').trim();
  const lineManager = String(raw.line_manager || '').trim();

  // Confirmed allocation rule:
  // - CONTRACT (DailyAttendanceForCLMS.xlsx): strictly from CostCentre column
  // - DIRECT (DailyAttendance.xlsx): strictly from Line Manager -> MF mapping (when mapping context is supplied)
  let mappedMf = '';
  let unmappedReason = '';
  if (sourceType === 'CONTRACT') {
    mappedMf = mapCostCentreToMf(costCentre, `${raw.division || ''} ${raw.work_station || ''} ${raw.mfg_operation || ''}`);
    unmappedReason = 'Unmapped Cost Centre';
  } else if (lineManagerMap !== undefined) {
    mappedMf = resolveLineManagerMf(lineManager, lineManagerMap);
    unmappedReason = lineManager ? 'Unmapped Line Manager' : 'Missing Line Manager';
  } else {
    mappedMf = mapCostCentreToMf(costCentre, `${raw.business_area || ''} ${raw.userdefined_10 || ''} ${raw.department || ''}`);
    unmappedReason = 'Unmapped Cost Centre';
  }

  const { isBlueCollar, reason } = classifyBlueCollar(raw, mappedMf, sourceType, unmappedReason);

  let netMins = Number(raw.net_mins || 0);
  const inTime = String(raw.in_time || '').trim();
  const outTime = String(raw.out_time || '').trim();
  if (netMins <= 0 && inTime && outTime) {
    const inM = parseTimeToMinutes(inTime);
    const outM = parseTimeToMinutes(outTime);
    if (inM !== null && outM !== null) {
      let diff = outM - inM;
      if (diff <= 0) diff += 1440;
      const brk = Number(raw.break_mins || 0);
      if (diff > 0 && diff <= 1080) {
        netMins = Math.max(0, diff - brk);
      }
    }
  }

  const status = classifyAttendanceStatus({
    shift_code: raw.shift_code,
    remark: raw.remark,
    lv_day: raw.lv_day,
    od_day: raw.od_day,
    comp_off: raw.comp_off,
    in_time: inTime,
    out_time: outTime,
    net_mins: netMins,
    is_regularized: raw.is_regularized,
  });

  const alloc = computeShiftAllocation(status, raw.shift_code || '', inTime, outTime, netMins);
  const locationDesc = String(raw.location_description || '').trim();
  const locationCode = String(raw.location_code || '').trim();
  const locationCombined = String(raw.location || '').trim() || locationDesc || locationCode;

  return {
    record_key: `${sourceType}::${empNo}::${dateIso}`,
    source_type: sourceType,
    emp_no: empNo,
    name: String(raw.name || '').trim(),
    attendance_date: dateIso,
    joined_on: String(raw.joined_on || '').trim(),
    last_working_day: String(raw.last_working_day || '').trim(),
    category: String(raw.category || (sourceType === 'CONTRACT' ? 'Contract' : 'Direct')).trim(),
    location: locationCombined,
    location_code: locationCode,
    location_description: locationDesc,
    contractor_code: String(raw.contractor_code || '').trim(),
    contractor_name: String(raw.contractor_name || '').trim(),
    contract_type: String(raw.contract_type || '').trim(),
    contract_ref_no: String(raw.contract_ref_no || '').trim(),
    skill_type: String(raw.skill_type || '').trim(),
    skill_level: String(raw.skill_level || '').trim(),
    core_non_core: String(raw.core_non_core || '').trim(),
    mfg_operation: String(raw.mfg_operation || '').trim(),
    division: String(raw.division || '').trim(),
    work_station: String(raw.work_station || '').trim(),
    cost_code: String(raw.cost_code || '').trim(),
    cost_centre: costCentre,
    mapped_mf: mappedMf,
    business_area: String(raw.business_area || '').trim(),
    grade: String(raw.grade || '').trim(),
    designation: String(raw.designation || '').trim(),
    line_manager: lineManager,
    department: String(raw.department || '').trim(),
    sub_category_code: String(raw.sub_category_code || '').trim(),
    daily_report: String(raw.daily_report || '').trim(),
    monthly_report: String(raw.monthly_report || '').trim(),
    linewise_report: String(raw.linewise_report || '').trim(),
    userdefined_10: String(raw.userdefined_10 || '').trim(),
    nature_of_work: String(raw.nature_of_work || '').trim(),
    shift_code: String(raw.shift_code || '').trim().toUpperCase(),
    shift_name: String(raw.shift_name || '').trim(),
    in_time: inTime,
    out_time: outTime,
    meal_in: String(raw.meal_in || '').trim(),
    meal_out: String(raw.meal_out || '').trim(),
    break_mins: Math.max(0, Math.round(Number(raw.break_mins || 0))),
    net_mins: Math.max(0, Math.round(netMins)),
    late_in_mins: Math.max(0, Math.round(Number(raw.late_in_mins || 0))),
    early_out_mins: Math.max(0, Math.round(Number(raw.early_out_mins || 0))),
    meal_late_in_mins: Math.max(0, Math.round(Number(raw.meal_late_in_mins || 0))),
    meal_early_out_mins: Math.max(0, Math.round(Number(raw.meal_early_out_mins || 0))),
    overtime_mins: Math.max(0, Math.round(Number(raw.overtime_mins || 0))),
    short_mins: Math.max(0, Math.round(Number(raw.short_mins || 0))),
    comp_off: String(raw.comp_off || '').trim(),
    lv_day: String(raw.lv_day || '').trim(),
    od_day: String(raw.od_day || '').trim(),
    is_regularized: String(raw.is_regularized || '').trim().toUpperCase() === 'YES' ? 'YES' : String(raw.is_regularized || '').trim(),
    punch_source: String(raw.punch_source || '').trim(),
    remark: String(raw.remark || '').trim(),
    is_blue_collar: isBlueCollar,
    exclusion_reason: reason,
    attendance_status: status,
    ...alloc,
  };
}

export interface AbsenteeismStats {
  present_count: number;
  od_count: number;
  absent_count: number;
  leave_count: number;
  wo_count: number;
  scheduled_count: number;
  eligible_count: number;
  absent_total: number; // absent + leave
  absenteeism_pct: number;
  shift_eq_total: number;
  shift_eq_a: number;
  shift_eq_b: number;
  shift_eq_c: number;
  shift_12h_count: number;
  physical_present: number;
  direct_eq: number;
  contract_eq: number;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeAbsenteeismStats(records: NormalizedBiometricRecord[]): AbsenteeismStats {
  let present_count = 0;
  let od_count = 0;
  let absent_count = 0;
  let leave_count = 0;
  let wo_count = 0;
  let scheduled_count = 0;
  let shift_eq_total = 0;
  let shift_eq_a = 0;
  let shift_eq_b = 0;
  let shift_eq_c = 0;
  let shift_12h_count = 0;
  let direct_eq = 0;
  let contract_eq = 0;

  for (const r of records) {
    if (r.attendance_status === 'PRESENT') present_count++;
    else if (r.attendance_status === 'OD') od_count++;
    else if (r.attendance_status === 'ABSENT') absent_count++;
    else if (r.attendance_status === 'LEAVE') leave_count++;
    else if (r.attendance_status === 'WO') wo_count++;
    else if (r.attendance_status === 'SCHEDULED') scheduled_count++;

    if (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD') {
      shift_eq_total += r.shift_equivalent;
      shift_eq_a += r.eq_shift_a;
      shift_eq_b += r.eq_shift_b;
      shift_eq_c += r.eq_shift_c;
      if (r.is_12h_shift) shift_12h_count++;
      if (r.source_type === 'CONTRACT') contract_eq += r.shift_equivalent;
      else direct_eq += r.shift_equivalent;
    }
  }

  const eligible_count = present_count + od_count + absent_count + leave_count;
  const absent_total = absent_count + leave_count;
  const absenteeism_pct = eligible_count > 0 ? round1((absent_total / eligible_count) * 100) : 0;

  return {
    present_count,
    od_count,
    absent_count,
    leave_count,
    wo_count,
    scheduled_count,
    eligible_count,
    absent_total,
    absenteeism_pct,
    shift_eq_total: round1(shift_eq_total),
    shift_eq_a: round1(shift_eq_a),
    shift_eq_b: round1(shift_eq_b),
    shift_eq_c: round1(shift_eq_c),
    shift_12h_count,
    physical_present: present_count + od_count,
    direct_eq: round1(direct_eq),
    contract_eq: round1(contract_eq),
  };
}

export interface ChronicEmployeeSummary {
  emp_key: string;
  source_type: BiometricSourceType;
  emp_no: string;
  name: string;
  mapped_mf: string;
  designation: string;
  line_manager: string;
  contractor_name: string;
  skill_type: string;
  category: string;
  joined_on: string;
  last_working_day: string;
  present_days: number;
  absent_days: number;
  leave_days: number;
  absent_total: number;
  eligible_days: number;
  absenteeism_pct: number;
  max_consec_absent: number;
  current_consec_absent: number;
  last_present_date: string;
  is_chronic: boolean;
  absent_dates: string[];
  shift_12h_days: number;
  late_in_days: number;
  regularized_days: number;
}

export function computeEmployeeSummaries(records: NormalizedBiometricRecord[]): ChronicEmployeeSummary[] {
  const byEmp = new Map<string, NormalizedBiometricRecord[]>();
  for (const r of records) {
    const key = `${r.source_type}::${r.emp_no}`;
    const arr = byEmp.get(key) || [];
    arr.push(r);
    byEmp.set(key, arr);
  }

  const out: ChronicEmployeeSummary[] = [];
  for (const [key, list] of byEmp.entries()) {
    list.sort((a, b) => a.attendance_date.localeCompare(b.attendance_date));
    const latest = list[list.length - 1];
    let presentDays = 0;
    let absentDays = 0;
    let leaveDays = 0;
    let consec = 0;
    let maxConsec = 0;
    let lastPresent = '';
    let shift12 = 0;
    let lateDays = 0;
    let regDays = 0;
    const absentDates: string[] = [];

    for (const r of list) {
      if (r.attendance_status === 'WO' || r.attendance_status === 'SCHEDULED') continue;
      if (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD') {
        presentDays++;
        consec = 0;
        lastPresent = r.attendance_date;
        if (r.is_12h_shift) shift12++;
        if (r.late_in_mins > 0) lateDays++;
        if (r.is_regularized === 'YES') regDays++;
      } else {
        if (r.attendance_status === 'LEAVE') leaveDays++;
        else absentDays++;
        consec++;
        if (consec > maxConsec) maxConsec = consec;
        absentDates.push(`${r.attendance_date.slice(8, 10)}/${r.attendance_date.slice(5, 7)}${r.attendance_status === 'LEAVE' ? ' (L)' : ' (A)'}`);
      }
    }

    const absentTotal = absentDays + leaveDays;
    const eligible = presentDays + absentTotal;
    out.push({
      emp_key: key,
      source_type: latest.source_type,
      emp_no: latest.emp_no,
      name: latest.name,
      mapped_mf: latest.mapped_mf,
      designation: latest.designation,
      line_manager: latest.line_manager,
      contractor_name: latest.contractor_name,
      skill_type: latest.skill_type,
      category: latest.category,
      joined_on: list.find((x) => x.joined_on)?.joined_on || '',
      last_working_day: list.slice().reverse().find((x) => x.last_working_day)?.last_working_day || '',
      present_days: presentDays,
      absent_days: absentDays,
      leave_days: leaveDays,
      absent_total: absentTotal,
      eligible_days: eligible,
      absenteeism_pct: eligible > 0 ? round1((absentTotal / eligible) * 100) : 0,
      max_consec_absent: maxConsec,
      current_consec_absent: consec,
      last_present_date: lastPresent,
      is_chronic: absentTotal >= 3 || maxConsec >= 3,
      absent_dates: absentDates,
      shift_12h_days: shift12,
      late_in_days: lateDays,
      regularized_days: regDays,
    });
  }

  return out.sort((a, b) => (b.absent_total - a.absent_total) || (b.max_consec_absent - a.max_consec_absent) || a.name.localeCompare(b.name));
}

// ============================================================================
// PRODUCTION vs MANPOWER CORRELATION ANALYTICS (PLANT -> MF -> SHIFT)
// ============================================================================

export interface ProdDailyShiftDatum {
  date: string; // YYYY-MM-DD
  mf: string;
  plan_a: number;
  plan_b: number;
  plan_c: number;
  plan_total: number;
  tl_a: number;
  tl_b: number;
  tl_c: number;
  tl_total: number;
  mb51_total: number;
  effective_actual_total: number;
}

export type CorrelationLevel = 'PLANT' | 'MF' | 'SHIFT';

export interface CorrelationPoint {
  key: string;
  label: string;
  date: string;
  mf: string;
  shift: 'ALL' | 'A' | 'B' | 'C';
  prod_plan: number;
  prod_actual: number;
  prod_ach_pct: number;
  mp_plan: number;
  mp_actual_eq: number;
  mp_direct_eq: number;
  mp_contract_eq: number;
  mp_fill_pct: number;
  mp_gap: number;
  output_per_head_plan: number;
  output_per_head_actual: number;
  productivity_index_pct: number;
  actual_source: 'TL' | 'MB51' | 'NONE';
}

export interface CorrelationSummary {
  level: CorrelationLevel;
  pearson_r: number | null;
  pearson_fill_vs_ach: number | null;
  sample_size: number;
  total_prod_plan: number;
  total_prod_actual: number;
  prod_ach_pct: number;
  total_mp_plan: number;
  total_mp_actual_eq: number;
  mp_fill_pct: number;
  avg_output_per_head_plan: number;
  avg_output_per_head_actual: number;
  productivity_index_pct: number;
  strength_label: string;
  points: CorrelationPoint[];
}

export function computePearsonCorrelation(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den <= 1e-12) return null;
  return Math.round((num / den) * 1000) / 1000;
}

export function describeCorrelationStrength(r: number | null): string {
  if (r === null) return 'Insufficient paired points';
  const abs = Math.abs(r);
  const dir = r >= 0 ? 'positive' : 'negative';
  if (abs >= 0.7) return `Strong ${dir}`;
  if (abs >= 0.4) return `Moderate ${dir}`;
  if (abs >= 0.2) return `Weak ${dir}`;
  return 'No clear linear link';
}

export function computeManpowerProdCorrelation(
  bioRecords: NormalizedBiometricRecord[],
  prodRows: ProdDailyShiftDatum[],
  mpPlanByMf: Record<string, number>,
  level: CorrelationLevel,
  opts?: { mfFilter?: string; shiftFilter?: string; allowedMfs?: string[] }
): CorrelationSummary {
  const mfFilter = opts?.mfFilter && opts.mfFilter !== 'ALL' ? opts.mfFilter.toLowerCase() : '';
  const shiftFilter = opts?.shiftFilter && opts.shiftFilter !== 'ALL' ? opts.shiftFilter.toUpperCase() : '';
  const allowedSet = opts?.allowedMfs ? new Set(opts.allowedMfs.map((m) => m.toLowerCase())) : null;

  const mpPass = (mf: string) => {
    const low = String(mf || '').toLowerCase();
    if (!low) return false;
    if (allowedSet && !allowedSet.has(low)) return false;
    if (mfFilter && low !== mfFilter) return false;
    return true;
  };

  // Bucket biometric equivalents by date::mf
  type MpAgg = { eqA: number; eqB: number; eqC: number; eqAll: number; dirEq: number; conEq: number; dirA: number; dirB: number; dirC: number; conA: number; conB: number; conC: number };
  const emptyAgg = (): MpAgg => ({ eqA: 0, eqB: 0, eqC: 0, eqAll: 0, dirEq: 0, conEq: 0, dirA: 0, dirB: 0, dirC: 0, conA: 0, conB: 0, conC: 0 });
  const mpByDateMf = new Map<string, MpAgg>();
  const datesSet = new Set<string>();
  const canonicalMfMap = new Map<string, string>();

  for (const r of bioRecords) {
    if (!mpPass(r.mapped_mf)) continue;
    datesSet.add(r.attendance_date);
    canonicalMfMap.set(r.mapped_mf.toLowerCase(), r.mapped_mf);
    const dk = `${r.attendance_date}::${r.mapped_mf.toLowerCase()}`;
    const agg = mpByDateMf.get(dk) || emptyAgg();
    if (r.attendance_status === 'PRESENT' || r.attendance_status === 'OD') {
      agg.eqA += r.eq_shift_a;
      agg.eqB += r.eq_shift_b;
      agg.eqC += r.eq_shift_c;
      agg.eqAll += r.shift_equivalent;
      if (r.source_type === 'CONTRACT') {
        agg.conEq += r.shift_equivalent;
        agg.conA += r.eq_shift_a;
        agg.conB += r.eq_shift_b;
        agg.conC += r.eq_shift_c;
      } else {
        agg.dirEq += r.shift_equivalent;
        agg.dirA += r.eq_shift_a;
        agg.dirB += r.eq_shift_b;
        agg.dirC += r.eq_shift_c;
      }
    }
    mpByDateMf.set(dk, agg);
  }

  const prodByDateMf = new Map<string, ProdDailyShiftDatum>();
  for (const pr of prodRows) {
    if (!mpPass(pr.mf)) continue;
    datesSet.add(pr.date);
    canonicalMfMap.set(pr.mf.toLowerCase(), pr.mf);
    const dk = `${pr.date}::${pr.mf.toLowerCase()}`;
    const cur = prodByDateMf.get(dk) || {
      date: pr.date,
      mf: pr.mf,
      plan_a: 0,
      plan_b: 0,
      plan_c: 0,
      plan_total: 0,
      tl_a: 0,
      tl_b: 0,
      tl_c: 0,
      tl_total: 0,
      mb51_total: 0,
      effective_actual_total: 0,
    };
    cur.plan_a += Number(pr.plan_a || 0);
    cur.plan_b += Number(pr.plan_b || 0);
    cur.plan_c += Number(pr.plan_c || 0);
    cur.plan_total += Number(pr.plan_total || 0);
    cur.tl_a += Number(pr.tl_a || 0);
    cur.tl_b += Number(pr.tl_b || 0);
    cur.tl_c += Number(pr.tl_c || 0);
    cur.tl_total += Number(pr.tl_total || 0);
    cur.mb51_total += Number(pr.mb51_total || 0);
    cur.effective_actual_total += Number(pr.effective_actual_total || 0);
    prodByDateMf.set(dk, cur);
  }

  const planLookup = (mf: string): number => {
    for (const [k, v] of Object.entries(mpPlanByMf || {})) {
      if (k.toLowerCase() === mf.toLowerCase()) return Number(v || 0);
    }
    return 0;
  };

  const makePoint = (
    key: string,
    label: string,
    date: string,
    mf: string,
    shift: 'ALL' | 'A' | 'B' | 'C',
    prodPlan: number,
    prodActual: number,
    mpPlan: number,
    mpActualEq: number,
    mpDirectEq: number,
    mpContractEq: number,
    actualSource: 'TL' | 'MB51' | 'NONE'
  ): CorrelationPoint => {
    const pPlan = Math.round(prodPlan);
    const pAct = Math.round(prodActual);
    const ophPlan = mpPlan > 0 ? round1(pPlan / mpPlan) : 0;
    const ophAct = mpActualEq > 0 ? round1(pAct / mpActualEq) : 0;
    return {
      key,
      label,
      date,
      mf,
      shift,
      prod_plan: pPlan,
      prod_actual: pAct,
      prod_ach_pct: pPlan > 0 ? round1((pAct / pPlan) * 100) : 0,
      mp_plan: round1(mpPlan),
      mp_actual_eq: round1(mpActualEq),
      mp_direct_eq: round1(mpDirectEq),
      mp_contract_eq: round1(mpContractEq),
      mp_fill_pct: mpPlan > 0 ? round1((mpActualEq / mpPlan) * 100) : 0,
      mp_gap: round1(mpActualEq - mpPlan),
      output_per_head_plan: ophPlan,
      output_per_head_actual: ophAct,
      productivity_index_pct: ophPlan > 0 ? round1((ophAct / ophPlan) * 100) : 0,
      actual_source: actualSource,
    };
  };

  const dates = Array.from(datesSet).sort();
  const mfs = Array.from(canonicalMfMap.values()).sort();
  const points: CorrelationPoint[] = [];

  if (level === 'PLANT') {
    for (const d of dates) {
      let prodPlan = 0;
      let prodActual = 0;
      let mpPlan = 0;
      let mpEq = 0;
      let dirEq = 0;
      let conEq = 0;
      let usedTl = false;
      let usedMb = false;
      let hasMp = false;

      for (const mf of mfs) {
        const dk = `${d}::${mf.toLowerCase()}`;
        const mp = mpByDateMf.get(dk);
        const pr = prodByDateMf.get(dk);
        if (!mp && !pr) continue;
        if (mp) {
          hasMp = true;
          mpEq += shiftFilter === 'A' ? mp.eqA : shiftFilter === 'B' ? mp.eqB : shiftFilter === 'C' ? mp.eqC : mp.eqAll;
          dirEq += shiftFilter === 'A' ? mp.dirA : shiftFilter === 'B' ? mp.dirB : shiftFilter === 'C' ? mp.dirC : mp.dirEq;
          conEq += shiftFilter === 'A' ? mp.conA : shiftFilter === 'B' ? mp.conB : shiftFilter === 'C' ? mp.conC : mp.conEq;
        }
        const dailyPlanMp = planLookup(mf);
        mpPlan += shiftFilter ? dailyPlanMp / 3 : dailyPlanMp;
        if (pr) {
          if (shiftFilter === 'A') {
            prodPlan += pr.plan_a;
            prodActual += pr.tl_a;
            if (pr.tl_a > 0) usedTl = true;
          } else if (shiftFilter === 'B') {
            prodPlan += pr.plan_b;
            prodActual += pr.tl_b;
            if (pr.tl_b > 0) usedTl = true;
          } else if (shiftFilter === 'C') {
            prodPlan += pr.plan_c;
            prodActual += pr.tl_c;
            if (pr.tl_c > 0) usedTl = true;
          } else {
            prodPlan += pr.plan_total;
            if (pr.mb51_total > 0) {
              prodActual += pr.mb51_total;
              usedMb = true;
            } else if (pr.effective_actual_total > 0) {
              prodActual += pr.effective_actual_total;
              usedTl = true;
            } else if (pr.tl_total > 0) {
              prodActual += pr.tl_total;
              usedTl = true;
            }
          }
        }
      }
      if (!hasMp && prodPlan <= 0 && prodActual <= 0) continue;
      if (hasMp && mpEq <= 0 && prodPlan <= 0 && prodActual <= 0) continue;
      points.push(
        makePoint(
          d,
          d,
          d,
          mfFilter ? canonicalMfMap.get(mfFilter) || mfFilter : 'ALL',
          (shiftFilter as 'A' | 'B' | 'C') || 'ALL',
          prodPlan,
          prodActual,
          mpPlan,
          mpEq,
          dirEq,
          conEq,
          usedMb ? 'MB51' : usedTl ? 'TL' : 'NONE'
        )
      );
    }
  } else if (level === 'MF') {
    for (const d of dates) {
      for (const mf of mfs) {
        const dk = `${d}::${mf.toLowerCase()}`;
        const mp = mpByDateMf.get(dk);
        const pr = prodByDateMf.get(dk);
        if (!mp && !pr) continue;
        const mpEq = mp ? (shiftFilter === 'A' ? mp.eqA : shiftFilter === 'B' ? mp.eqB : shiftFilter === 'C' ? mp.eqC : mp.eqAll) : 0;
        const dirEq = mp ? (shiftFilter === 'A' ? mp.dirA : shiftFilter === 'B' ? mp.dirB : shiftFilter === 'C' ? mp.dirC : mp.dirEq) : 0;
        const conEq = mp ? (shiftFilter === 'A' ? mp.conA : shiftFilter === 'B' ? mp.conB : shiftFilter === 'C' ? mp.conC : mp.conEq) : 0;
        const mpPlan = shiftFilter ? planLookup(mf) / 3 : planLookup(mf);
        let prodPlan = 0;
        let prodActual = 0;
        let src: 'TL' | 'MB51' | 'NONE' = 'NONE';
        if (pr) {
          if (shiftFilter === 'A') { prodPlan = pr.plan_a; prodActual = pr.tl_a; src = pr.tl_a > 0 ? 'TL' : 'NONE'; }
          else if (shiftFilter === 'B') { prodPlan = pr.plan_b; prodActual = pr.tl_b; src = pr.tl_b > 0 ? 'TL' : 'NONE'; }
          else if (shiftFilter === 'C') { prodPlan = pr.plan_c; prodActual = pr.tl_c; src = pr.tl_c > 0 ? 'TL' : 'NONE'; }
          else {
            prodPlan = pr.plan_total;
            if (pr.mb51_total > 0) { prodActual = pr.mb51_total; src = 'MB51'; }
            else if (pr.effective_actual_total > 0) { prodActual = pr.effective_actual_total; src = 'TL'; }
            else if (pr.tl_total > 0) { prodActual = pr.tl_total; src = 'TL'; }
          }
        }
        if (mpEq <= 0 && prodPlan <= 0 && prodActual <= 0) continue;
        points.push(makePoint(dk, `${d} · ${mf}`, d, mf, (shiftFilter as 'A' | 'B' | 'C') || 'ALL', prodPlan, prodActual, mpPlan, mpEq, dirEq, conEq, src));
      }
    }
  } else {
    // SHIFT level: Date x MF x Shift (A/B/C)
    const shifts: Array<'A' | 'B' | 'C'> = shiftFilter && ['A', 'B', 'C'].includes(shiftFilter)
      ? [shiftFilter as 'A' | 'B' | 'C']
      : ['A', 'B', 'C'];
    for (const d of dates) {
      for (const mf of mfs) {
        const dk = `${d}::${mf.toLowerCase()}`;
        const mp = mpByDateMf.get(dk);
        const pr = prodByDateMf.get(dk);
        if (!mp && !pr) continue;
        const shiftMpPlan = planLookup(mf) / 3;
        for (const sh of shifts) {
          const mpEq = mp ? (sh === 'A' ? mp.eqA : sh === 'B' ? mp.eqB : mp.eqC) : 0;
          const dirEq = mp ? (sh === 'A' ? mp.dirA : sh === 'B' ? mp.dirB : mp.dirC) : 0;
          const conEq = mp ? (sh === 'A' ? mp.conA : sh === 'B' ? mp.conB : mp.conC) : 0;
          const prodPlan = pr ? (sh === 'A' ? pr.plan_a : sh === 'B' ? pr.plan_b : pr.plan_c) : 0;
          const prodActual = pr ? (sh === 'A' ? pr.tl_a : sh === 'B' ? pr.tl_b : pr.tl_c) : 0;
          if (mpEq <= 0 && prodPlan <= 0 && prodActual <= 0) continue;
          points.push(makePoint(`${dk}::${sh}`, `${d} · ${mf} · Shift ${sh}`, d, mf, sh, prodPlan, prodActual, shiftMpPlan, mpEq, dirEq, conEq, prodActual > 0 ? 'TL' : 'NONE'));
        }
      }
    }
  }

  // Paired points with both MP actual > 0 and production actual > 0 for Pearson r
  const paired = points.filter((p) => p.mp_actual_eq > 0 && p.prod_actual > 0);
  const r = computePearsonCorrelation(
    paired.map((p) => p.mp_actual_eq),
    paired.map((p) => p.prod_actual)
  );
  const pairedPct = points.filter((p) => p.mp_plan > 0 && p.prod_plan > 0 && p.mp_actual_eq > 0 && p.prod_actual > 0);
  const rFillAch = computePearsonCorrelation(
    pairedPct.map((p) => p.mp_fill_pct),
    pairedPct.map((p) => p.prod_ach_pct)
  );

  const totalProdPlan = Math.round(points.reduce((s, p) => s + p.prod_plan, 0));
  const totalProdActual = Math.round(points.reduce((s, p) => s + p.prod_actual, 0));
  const totalMpPlan = round1(points.reduce((s, p) => s + p.mp_plan, 0));
  const totalMpActualEq = round1(points.reduce((s, p) => s + p.mp_actual_eq, 0));
  const avgOphPlan = totalMpPlan > 0 ? round1(totalProdPlan / totalMpPlan) : 0;
  const avgOphAct = totalMpActualEq > 0 ? round1(totalProdActual / totalMpActualEq) : 0;

  return {
    level,
    pearson_r: r,
    pearson_fill_vs_ach: rFillAch,
    sample_size: paired.length,
    total_prod_plan: totalProdPlan,
    total_prod_actual: totalProdActual,
    prod_ach_pct: totalProdPlan > 0 ? round1((totalProdActual / totalProdPlan) * 100) : 0,
    total_mp_plan: totalMpPlan,
    total_mp_actual_eq: totalMpActualEq,
    mp_fill_pct: totalMpPlan > 0 ? round1((totalMpActualEq / totalMpPlan) * 100) : 0,
    avg_output_per_head_plan: avgOphPlan,
    avg_output_per_head_actual: avgOphAct,
    productivity_index_pct: avgOphPlan > 0 ? round1((avgOphAct / avgOphPlan) * 100) : 0,
    strength_label: describeCorrelationStrength(r),
    points,
  };
}

// ============================================================================
// ATTRITION ANALYSIS (DIRECT + CONTRACT)
// ============================================================================

export interface AttritionBreakdownRow {
  group: string;
  active_count: number;
  joiners_count: number;
  exits_count: number;
  attrition_pct: number;
}

export interface AttritionEmployeeEvent {
  emp_key: string;
  source_type: BiometricSourceType;
  emp_no: string;
  name: string;
  mapped_mf: string;
  contractor_name: string;
  line_manager: string;
  skill_type: string;
  designation: string;
  joined_on: string;
  last_working_day: string;
  event_type: 'JOINED' | 'EXITED' | 'JOINED_AND_EXITED';
  tenure_days: number | null;
  tenure_bucket: string;
}

export interface AttritionAnalysis {
  total_unique_headcount: number;
  active_headcount: number;
  opening_headcount: number;
  avg_headcount: number;
  joiners_count: number;
  exits_count: number;
  attrition_pct: number;
  by_mf: AttritionBreakdownRow[];
  by_workforce: AttritionBreakdownRow[];
  by_contractor: AttritionBreakdownRow[];
  by_tenure: Array<{ bucket: string; exits_count: number; share_pct: number }>;
  events: AttritionEmployeeEvent[];
}

function diffDaysIso(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso || startIso.length < 10 || endIso.length < 10) return null;
  const s = Date.parse(`${startIso.slice(0, 10)}T00:00:00Z`);
  const e = Date.parse(`${endIso.slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(s) || !Number.isFinite(e)) return null;
  return Math.max(0, Math.round((e - s) / 86400000));
}

function tenureBucketOf(days: number | null): string {
  if (days === null) return 'Unknown';
  if (days < 30) return '< 30 days';
  if (days < 90) return '30–90 days';
  if (days < 180) return '90–180 days';
  if (days < 365) return '180 days–1 yr';
  return '1 yr+';
}

export function computeAttritionAnalysis(
  records: NormalizedBiometricRecord[],
  periodStart: string,
  periodEnd: string
): AttritionAnalysis {
  const byEmp = new Map<string, NormalizedBiometricRecord[]>();
  for (const r of records) {
    const key = `${r.source_type}::${r.emp_no}`;
    const arr = byEmp.get(key) || [];
    arr.push(r);
    byEmp.set(key, arr);
  }

  const startRef = periodStart || '';
  const endRef = periodEnd || '9999-12-31';

  type EmpMeta = {
    key: string;
    source_type: BiometricSourceType;
    emp_no: string;
    name: string;
    mapped_mf: string;
    contractor_name: string;
    line_manager: string;
    skill_type: string;
    designation: string;
    joined_on: string;
    last_working_day: string;
    isJoiner: boolean;
    isExit: boolean;
    isActive: boolean;
    tenureDays: number | null;
    tenureBucket: string;
  };

  const emps: EmpMeta[] = [];
  for (const [key, list] of byEmp.entries()) {
    list.sort((a, b) => a.attendance_date.localeCompare(b.attendance_date));
    const latest = list[list.length - 1];
    const joinedOn = list.find((x) => x.joined_on)?.joined_on || '';
    const lwd = list.slice().reverse().find((x) => x.last_working_day)?.last_working_day || '';
    const isJoiner = Boolean(joinedOn && (!startRef || joinedOn >= startRef) && joinedOn <= endRef);
    const isExit = Boolean(lwd && (!startRef || lwd >= startRef) && lwd <= endRef);
    const isActive = !lwd || lwd > endRef;
    const tRef = isExit ? lwd : endRef !== '9999-12-31' ? endRef : latest.attendance_date;
    const tenureDays = joinedOn ? diffDaysIso(joinedOn, tRef) : null;
    emps.push({
      key,
      source_type: latest.source_type,
      emp_no: latest.emp_no,
      name: latest.name,
      mapped_mf: latest.mapped_mf || 'Unmapped',
      contractor_name: latest.contractor_name || (latest.source_type === 'CONTRACT' ? 'Unspecified Contractor' : 'Direct / On-Roll'),
      line_manager: latest.line_manager || '',
      skill_type: latest.skill_type || '',
      designation: latest.designation || '',
      joined_on: joinedOn,
      last_working_day: lwd,
      isJoiner,
      isExit,
      isActive,
      tenureDays,
      tenureBucket: tenureBucketOf(tenureDays),
    });
  }

  const totalUnique = emps.length;
  const joinersCount = emps.filter((x) => x.isJoiner).length;
  const exitsCount = emps.filter((x) => x.isExit).length;
  const activeCount = emps.filter((x) => x.isActive).length;
  const openingCount = Math.max(0, activeCount + exitsCount - joinersCount);
  const avgHeadcount = openingCount > 0 || activeCount > 0 ? round1((openingCount + activeCount) / 2) : totalUnique;
  const attritionPct = avgHeadcount > 0 ? round1((exitsCount / avgHeadcount) * 100) : 0;

  const groupRollup = (keyFn: (e: EmpMeta) => string): AttritionBreakdownRow[] => {
    const map = new Map<string, { active: number; join: number; exit: number }>();
    for (const emp of emps) {
      const k = keyFn(emp);
      const g = map.get(k) || { active: 0, join: 0, exit: 0 };
      if (emp.isActive) g.active++;
      if (emp.isJoiner) g.join++;
      if (emp.isExit) g.exit++;
      map.set(k, g);
    }
    return Array.from(map.entries())
      .map(([group, v]) => {
        const opening = Math.max(0, v.active + v.exit - v.join);
        const avg = (opening + v.active) / 2;
        return {
          group,
          active_count: v.active,
          joiners_count: v.join,
          exits_count: v.exit,
          attrition_pct: avg > 0 ? round1((v.exit / avg) * 100) : 0,
        };
      })
      .sort((a, b) => (b.exits_count - a.exits_count) || (b.attrition_pct - a.attrition_pct) || a.group.localeCompare(b.group));
  };

  const bucketOrder = ['< 30 days', '30–90 days', '90–180 days', '180 days–1 yr', '1 yr+', 'Unknown'];
  const tenureCounts = new Map<string, number>();
  for (const b of bucketOrder) tenureCounts.set(b, 0);
  for (const emp of emps) {
    if (!emp.isExit) continue;
    tenureCounts.set(emp.tenureBucket, (tenureCounts.get(emp.tenureBucket) || 0) + 1);
  }
  const byTenure = bucketOrder.map((bucket) => {
    const cnt = tenureCounts.get(bucket) || 0;
    return {
      bucket,
      exits_count: cnt,
      share_pct: exitsCount > 0 ? round1((cnt / exitsCount) * 100) : 0,
    };
  });

  const events: AttritionEmployeeEvent[] = emps
    .filter((x) => x.isJoiner || x.isExit)
    .map((x) => ({
      emp_key: x.key,
      source_type: x.source_type,
      emp_no: x.emp_no,
      name: x.name,
      mapped_mf: x.mapped_mf,
      contractor_name: x.contractor_name,
      line_manager: x.line_manager,
      skill_type: x.skill_type,
      designation: x.designation,
      joined_on: x.joined_on,
      last_working_day: x.last_working_day,
      event_type: (x.isJoiner && x.isExit ? 'JOINED_AND_EXITED' : x.isExit ? 'EXITED' : 'JOINED') as AttritionEmployeeEvent['event_type'],
      tenure_days: x.tenureDays,
      tenure_bucket: x.tenureBucket,
    }))
    .sort((a, b) => {
      const rank = (ev: string) => (ev === 'EXITED' || ev === 'JOINED_AND_EXITED' ? 0 : 1);
      return rank(a.event_type) - rank(b.event_type) || (b.last_working_day || b.joined_on).localeCompare(a.last_working_day || a.joined_on);
    });

  return {
    total_unique_headcount: totalUnique,
    active_headcount: activeCount,
    opening_headcount: openingCount,
    avg_headcount: avgHeadcount,
    joiners_count: joinersCount,
    exits_count: exitsCount,
    attrition_pct: attritionPct,
    by_mf: groupRollup((x) => x.mapped_mf),
    by_workforce: groupRollup((x) => (x.source_type === 'CONTRACT' ? 'Contract' : 'Direct / On-Roll')),
    by_contractor: groupRollup((x) => x.contractor_name).filter((r) => r.group !== 'Direct / On-Roll'),
    by_tenure: byTenure,
    events,
  };
}

// ============================================================================
// LONG ABSENTEEISM ANALYSIS
// ============================================================================

export type LongAbsentSeverity = 'WATCH' | 'HIGH' | 'CRITICAL';

export interface LongAbsenteeismEmployee extends ChronicEmployeeSummary {
  severity: LongAbsentSeverity;
  owner_label: string;
}

export interface LongAbsenteeismAnalysis {
  min_streak: number;
  total_employees: number;
  flagged_count: number;
  watch_count: number;    // 3-4 days
  high_count: number;     // 5-6 days
  critical_count: number; // 7+ days
  total_absent_days_lost: number;
  by_mf: Array<{ group: string; flagged: number; critical: number; days_lost: number }>;
  by_workforce: Array<{ group: string; flagged: number; critical: number; days_lost: number }>;
  employees: LongAbsenteeismEmployee[];
}

export function computeLongAbsenteeism(
  records: NormalizedBiometricRecord[],
  minStreak = 3
): LongAbsenteeismAnalysis {
  const summaries = computeEmployeeSummaries(records);
  const employees: LongAbsenteeismEmployee[] = [];
  let watchCount = 0;
  let highCount = 0;
  let criticalCount = 0;
  let daysLost = 0;

  for (const s of summaries) {
    if (s.max_consec_absent < minStreak) continue;
    const severity: LongAbsentSeverity =
      s.max_consec_absent >= 7 ? 'CRITICAL' : s.max_consec_absent >= 5 ? 'HIGH' : 'WATCH';
    if (severity === 'CRITICAL') criticalCount++;
    else if (severity === 'HIGH') highCount++;
    else watchCount++;
    daysLost += s.absent_total;
    employees.push({
      ...s,
      severity,
      owner_label: s.source_type === 'CONTRACT' ? (s.contractor_name || 'Contract') : (s.line_manager || '--'),
    });
  }

  employees.sort(
    (a, b) =>
      b.max_consec_absent - a.max_consec_absent ||
      b.current_consec_absent - a.current_consec_absent ||
      b.absent_total - a.absent_total ||
      a.name.localeCompare(b.name)
  );

  const rollup = (keyFn: (e: LongAbsenteeismEmployee) => string) => {
    const m = new Map<string, { flagged: number; critical: number; days_lost: number }>();
    for (const e of employees) {
      const k = keyFn(e);
      const v = m.get(k) || { flagged: 0, critical: 0, days_lost: 0 };
      v.flagged++;
      if (e.severity === 'CRITICAL') v.critical++;
      v.days_lost += e.absent_total;
      m.set(k, v);
    }
    return Array.from(m.entries())
      .map(([group, v]) => ({ group, ...v }))
      .sort((a, b) => b.days_lost - a.days_lost || b.flagged - a.flagged);
  };

  return {
    min_streak: minStreak,
    total_employees: summaries.length,
    flagged_count: employees.length,
    watch_count: watchCount,
    high_count: highCount,
    critical_count: criticalCount,
    total_absent_days_lost: daysLost,
    by_mf: rollup((e) => e.mapped_mf || 'Unmapped'),
    by_workforce: rollup((e) => (e.source_type === 'CONTRACT' ? 'Contract' : 'Direct / On-Roll')),
    employees,
  };
}
