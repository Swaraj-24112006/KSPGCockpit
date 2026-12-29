export type ShiftCode = 'A' | 'B' | 'C';

export interface TLUserScope {
  role?: string;
  assigned_mf?: string;
  assigned_mfs?: string[];
  assigned_shift?: string;
  assigned_shifts?: string[];
}

export interface TLPlanRow {
  date: string;
  mf: string;
  line?: string;
  part: string;
  name?: string;
  shift_a?: number;
  shift_b?: number;
  shift_c?: number;
}

export interface TLSavedActualRow {
  date: string;
  mf: string;
  line?: string;
  part: string;
  name?: string;
  shift: string;
  plan_qty?: number;
  actual_qty?: number;
  scrap_qty?: number;
  downtime_mins?: number;
  team_leader?: string;
  remarks?: string;
  updated_at?: string;
  workflow_status?: string;
  supervisor_remark?: string;
  coordinator_remark?: string;
  mf_manager_remark?: string;
  is_unplanned?: number | boolean;
  created_on_date?: string;
}

export interface TLRowView {
  date: string;
  mf: string;
  line: string;
  part: string;
  name: string;
  shift: ShiftCode;
  plan_qty: number;
  actual_qty: number | null;
  scrap_qty: number;
  downtime_mins: number;
  team_leader: string;
  remarks: string;
  updated_at: string;
  workflow_status: string;
  reviewer_note: string;
  is_saved: boolean;
  is_unplanned: boolean;
  tl_locked: boolean;
}

export function normalizeMfShort(raw: string): string {
  const s = String(raw || '').trim();
  const up = s.toUpperCase();
  if (up === 'ALL' || !up) return 'ALL';
  if (up === 'MF1' || up === 'M1' || up === 'MINI FACTORY 1') return 'MF1';
  if (up === 'MF2' || up === 'M2' || up === 'MINI FACTORY 2') return 'MF2';
  if (up === 'MF3' || up === 'M3' || up === 'MINI FACTORY 3') return 'MF3';
  if (up === 'MACHINING' || up === 'M/C' || up === 'MC') return 'Machining';
  return s;
}

export function normalizeShiftCode(raw: string): ShiftCode {
  const up = String(raw || 'A').trim().toUpperCase().replace(/^SHIFT\s+/, '');
  if (up === 'B') return 'B';
  if (up === 'C') return 'C';
  return 'A';
}

function parseUserShiftList(user: TLUserScope | null | undefined): ShiftCode[] {
  if (!user) return ['A', 'B', 'C'];
  const raw = Array.isArray(user.assigned_shifts) && user.assigned_shifts.length
    ? user.assigned_shifts
    : String(user.assigned_shift || 'ALL').split(',');
  const out: ShiftCode[] = [];
  for (const item of raw) {
    const up = String(item || '').trim().toUpperCase().replace(/^SHIFT\s+/, '');
    if (!up) continue;
    if (up === 'ALL' || up === 'ALL_SHIFTS' || up === 'ALL SHIFTS') return ['A', 'B', 'C'];
    if ((up === 'A' || up === 'B' || up === 'C') && !out.includes(up as ShiftCode)) {
      out.push(up as ShiftCode);
    }
  }
  return out.length ? out : ['A', 'B', 'C'];
}

export function isShiftLockedForUser(user: TLUserScope | null | undefined): boolean {
  if (!user) return false;
  const role = String(user.role || '').toUpperCase();
  if (role !== 'TEAM_LEADER' && role !== 'SHIFT_SUPERVISOR') return false;
  return parseUserShiftList(user).length === 1;
}

export function getVisibleShiftTabs(user: TLUserScope | null | undefined): ShiftCode[] {
  if (!user) return ['A', 'B', 'C'];
  const role = String(user.role || '').toUpperCase();
  if (role === 'TEAM_LEADER' || role === 'SHIFT_SUPERVISOR') {
    return parseUserShiftList(user);
  }
  return ['A', 'B', 'C'];
}

export function getEffectiveTLShift(user: TLUserScope | null | undefined, requestedShift: string): ShiftCode {
  const visible = getVisibleShiftTabs(user);
  const req = normalizeShiftCode(requestedShift);
  if (visible.includes(req)) return req;
  return visible[0] || 'A';
}

export function makeTLRowKey(date: string, mf: string, part: string, shift: string): string {
  return `${String(date || '').trim()}::${normalizeMfShort(mf)}::${String(part || '').trim().toUpperCase()}::${normalizeShiftCode(shift)}`;
}

const TL_EDITABLE_STATUSES = new Set(['', 'PENDING_SUPERVISOR', 'RETURNED_TO_TL', 'REJECTED_BY_COORDINATOR']);

function formatReviewerNote(saved: TLSavedActualRow): string {
  return [
    saved.supervisor_remark ? `Sup: ${saved.supervisor_remark}` : '',
    saved.coordinator_remark ? `Coord: ${saved.coordinator_remark}` : '',
    saved.mf_manager_remark ? `MFM: ${saved.mf_manager_remark}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
}

function matchesSearch(query: string, row: { mf: string; line: string; part: string; name: string }): boolean {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const hay = `${row.mf} ${row.line} ${row.part} ${row.name}`.toLowerCase();
  return hay.includes(q);
}

/**
 * Builds the focused row list for Team Leader Shift Entry:
 * - Excludes zero shift plan entries unless the material was explicitly added/saved for that shift.
 * - Includes newly added unplanned materials (even if absent from the planner sheet or plan_qty === 0).
 * - Filters by date, mini factory scope, and optional search text.
 */
export function buildTeamLeaderShiftRows(params: {
  plannerRows: TLPlanRow[];
  savedActuals: TLSavedActualRow[];
  date: string;
  mfScope: string;
  shift: ShiftCode;
  searchQuery?: string;
  user?: TLUserScope | null;
}): TLRowView[] {
  const { plannerRows, savedActuals, date, shift, searchQuery = '', user } = params;
  const rawMfTokens = String(params.mfScope || 'ALL').split(',').map((x) => normalizeMfShort(x)).filter(Boolean);
  const isAllMfs = !rawMfTokens.length || rawMfTokens.includes('ALL');
  const matchesMfScope = (rowMf: string) => isAllMfs || rawMfTokens.includes(normalizeMfShort(rowMf));
  const shiftKey = shift === 'A' ? 'shift_a' : shift === 'B' ? 'shift_b' : 'shift_c';
  const isTeamLeader = String(user?.role || '').toUpperCase() === 'TEAM_LEADER';

  const savedMap = new Map<string, TLSavedActualRow>();
  for (const s of savedActuals || []) {
    if (!s || s.date !== date) continue;
    if (normalizeShiftCode(s.shift) !== shift) continue;
    if (!matchesMfScope(s.mf)) continue;
    savedMap.set(makeTLRowKey(s.date, s.mf, s.part, s.shift), s);
  }

  const seenKeys = new Set<string>();
  const rows: TLRowView[] = [];

  for (const r of plannerRows || []) {
    if (!r || (date && r.date !== date)) continue;
    if (!matchesMfScope(r.mf)) continue;

    const k = makeTLRowKey(r.date, r.mf, r.part, shift);
    if (seenKeys.has(k)) continue;
    seenKeys.add(k);

    const saved = savedMap.get(k);
    const planQty = Number(r[shiftKey] || 0);
    const isUnplannedSaved = Boolean(saved && (Number(saved.is_unplanned || 0) === 1 || saved.is_unplanned === true));
    const hasSavedActivity = Boolean(
      saved &&
        (isUnplannedSaved ||
          Number(saved.actual_qty || 0) > 0 ||
          Number(saved.scrap_qty || 0) > 0 ||
          Number(saved.downtime_mins || 0) > 0)
    );

    // Core rule: hide zero shift plan entries unless explicitly added/saved for this shift
    if (planQty <= 0 && !hasSavedActivity) continue;

    const wfStatus = saved ? String(saved.workflow_status || 'PENDING_SUPERVISOR') : '';
    const viewRow: TLRowView = {
      date: r.date,
      mf: normalizeMfShort(r.mf),
      line: String(r.line || r.mf || ''),
      part: String(r.part || '').trim(),
      name: String(r.name || r.part || '').trim(),
      shift,
      plan_qty: planQty,
      actual_qty: saved ? Number(saved.actual_qty || 0) : null,
      scrap_qty: saved ? Number(saved.scrap_qty || 0) : 0,
      downtime_mins: saved ? Number(saved.downtime_mins || 0) : 0,
      team_leader: saved ? String(saved.team_leader || '') : '',
      remarks: saved ? String(saved.remarks || '') : '',
      updated_at: saved ? String(saved.updated_at || '') : '',
      workflow_status: wfStatus,
      reviewer_note: saved ? formatReviewerNote(saved) : '',
      is_saved: Boolean(saved),
      is_unplanned: planQty <= 0 || isUnplannedSaved,
      tl_locked: isTeamLeader && Boolean(saved) && !TL_EDITABLE_STATUSES.has(wfStatus),
    };

    if (matchesSearch(searchQuery, viewRow)) {
      rows.push(viewRow);
    }
  }

  // Append saved/added materials that were NOT in plannerRows for this date/shift
  for (const [k, saved] of savedMap.entries()) {
    if (seenKeys.has(k)) continue;
    const planQty = Number(saved.plan_qty || 0);
    const wfStatus = String(saved.workflow_status || 'PENDING_SUPERVISOR');
    const viewRow: TLRowView = {
      date: saved.date,
      mf: normalizeMfShort(saved.mf),
      line: String(saved.line || saved.mf || ''),
      part: String(saved.part || '').trim(),
      name: String(saved.name || saved.part || '').trim(),
      shift,
      plan_qty: planQty,
      actual_qty: Number(saved.actual_qty || 0),
      scrap_qty: Number(saved.scrap_qty || 0),
      downtime_mins: Number(saved.downtime_mins || 0),
      team_leader: String(saved.team_leader || ''),
      remarks: String(saved.remarks || ''),
      updated_at: String(saved.updated_at || ''),
      workflow_status: wfStatus,
      reviewer_note: formatReviewerNote(saved),
      is_saved: true,
      is_unplanned: planQty <= 0 || Number(saved.is_unplanned || 0) === 1 || saved.is_unplanned === true,
      tl_locked: isTeamLeader && !TL_EDITABLE_STATUSES.has(wfStatus),
    };

    if (matchesSearch(searchQuery, viewRow)) {
      rows.push(viewRow);
    }
  }

  return rows;
}

export function isDuplicateTLMaterial(
  existingRows: Array<{ date: string; mf: string; part: string; shift: string }>,
  candidate: { date: string; mf: string; part: string; shift: string }
): boolean {
  const targetKey = makeTLRowKey(candidate.date, candidate.mf, candidate.part, candidate.shift);
  return existingRows.some((r) => makeTLRowKey(r.date, r.mf, r.part, r.shift) === targetKey);
}

export function computeTLSummaryTotals(
  rows: Array<{
    plan_qty: number;
    actual_qty: number;
    scrap_qty: number;
    downtime_mins: number;
    logged: boolean;
  }>
) {
  let totPlan = 0;
  let totAct = 0;
  let totScrap = 0;
  let totDt = 0;
  let loggedCnt = 0;

  for (const r of rows) {
    totPlan += Math.max(0, Number(r.plan_qty || 0));
    totAct += Math.max(0, Number(r.actual_qty || 0));
    totScrap += Math.max(0, Number(r.scrap_qty || 0));
    totDt += Math.max(0, Number(r.downtime_mins || 0));
    if (r.logged) loggedCnt++;
  }

  const totVar = totAct - totPlan;
  const totAch = totPlan > 0 ? (totAct / totPlan) * 100 : totAct > 0 ? 100 : 0;

  return {
    totPlan,
    totAct,
    totScrap,
    totDt,
    totVar,
    totAch,
    loggedCnt,
    totalRows: rows.length,
  };
}
