/**
 * dailyMdRbac.ts — Centralized Daily MD Report RBAC Matrix & Scope Utilities
 * =========================================================================
 * Single source of truth for view permissions, action permissions (A1-A10),
 * executive export rules, and scalable multi-MF / multi-Shift scope helpers.
 */

export type ViewAccessLevel = 'W' | 'R' | 'N';

export interface DailyMdTabDef {
  id: string;
  label: string;
  hasRmpmSubtabs?: boolean;
}

export const DAILY_MD_MF_CHOICES = [
  { id: 'MF1', label: 'MF1' },
  { id: 'MF2', label: 'MF2' },
  { id: 'MF3', label: 'MF3' },
  { id: 'M/C', label: 'Machining' },
] as const;

export const DAILY_MD_SHIFT_CHOICES = [
  { id: 'A', label: 'Shift A' },
  { id: 'B', label: 'Shift B' },
  { id: 'C', label: 'Shift C' },
] as const;

export const DAILY_MD_PLANT_WIDE_ROLES = new Set([
  'data_admin',
  'plant_head',
  'operation_head',
  'production_planner',
  'hr_team',
  'procurement_team',
]);

export const DAILY_MD_MF_SCOPED_ROLES = new Set([
  'mf_manager',
  'production_coordinator',
  'shift_supervisor',
  'team_leader',
]);

export const DAILY_MD_SHIFT_SCOPED_ROLES = new Set([
  'shift_supervisor',
  'team_leader',
]);

export const DAILY_MD_TAB_DEFS: readonly DailyMdTabDef[] = [
  { id: 'todo', label: 'To Do List' },
  { id: 'daily-report', label: 'Daily Report & Morning Plan' },
  { id: 'shift-report', label: 'Shift Plan vs Actual' },
  { id: 'team-leader', label: 'Team Leader Shift Entry' },
  { id: 'control-tower', label: 'Control Tower' },
  { id: 'daily-exec', label: 'Daily Executive Update' },
  { id: 'exec2', label: 'Executive Summary II' },
  { id: 'parts', label: 'Product Plan vs Actual' },
  { id: '4m', label: '4M & Escalation Register' },
  { id: 'rmpm', label: 'RMPM Monitoring', hasRmpmSubtabs: true },
  { id: 'crm', label: 'CRM Weekly Rollover' },
  { id: 'inv-tower', label: 'Inventory Control Tower' },
  { id: 'manpower-bio', label: 'Biometric Manpower' },
  { id: 'mp-calc', label: 'Manpower Calc & OT ARF' },
  { id: 'missing-price', label: 'Missing Price Exception' },
  { id: 'users', label: 'Users & Roles' },
  { id: 'data-hub', label: 'Data Entry & Uploads' },
];

export const DAILY_MD_VIEW_ACCESS: Record<string, Record<string, ViewAccessLevel>> = {
  DATA_ADMIN: {
    'control-tower': 'R', 'daily-exec': 'W', exec2: 'W', parts: 'W', '4m': 'W', rmpm: 'W', crm: 'W', 'inv-tower': 'W',
    'manpower-bio': 'W', 'mp-calc': 'W', 'missing-price': 'W', 'daily-report': 'W', 'shift-report': 'W',
    'team-leader': 'W', todo: 'W', users: 'W', 'data-hub': 'W',
  },
  PRODUCTION_PLANNER: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'R', parts: 'R', '4m': 'R', rmpm: 'R', crm: 'R', 'inv-tower': 'W',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'R', 'shift-report': 'R',
    'team-leader': 'R', todo: 'N', users: 'N', 'data-hub': 'W',
  },
  PRODUCTION_COORDINATOR: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'R', parts: 'W', '4m': 'W', rmpm: 'R', crm: 'R', 'inv-tower': 'W',
    'manpower-bio': 'W', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'W', 'shift-report': 'W',
    'team-leader': 'W', todo: 'W', users: 'N', 'data-hub': 'R',
  },
  MF_MANAGER: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'R', parts: 'W', '4m': 'W', rmpm: 'R', crm: 'R', 'inv-tower': 'W',
    'manpower-bio': 'W', 'mp-calc': 'W', 'missing-price': 'N', 'daily-report': 'W', 'shift-report': 'W',
    'team-leader': 'W', todo: 'W', users: 'N', 'data-hub': 'R',
  },
  PLANT_HEAD: {
    'control-tower': 'R', 'daily-exec': 'W', exec2: 'W', parts: 'W', '4m': 'W', rmpm: 'W', crm: 'W', 'inv-tower': 'W',
    'manpower-bio': 'W', 'mp-calc': 'W', 'missing-price': 'W', 'daily-report': 'W', 'shift-report': 'W',
    'team-leader': 'W', todo: 'R', users: 'N', 'data-hub': 'W',
  },
  OPERATION_HEAD: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'R', parts: 'R', '4m': 'R', rmpm: 'R', crm: 'R', 'inv-tower': 'R',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'R', 'shift-report': 'R',
    'team-leader': 'N', todo: 'R', users: 'N', 'data-hub': 'N',
  },
  SHIFT_SUPERVISOR: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'N', parts: 'W', '4m': 'W', rmpm: 'N', crm: 'N', 'inv-tower': 'N',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'W', 'shift-report': 'R',
    'team-leader': 'W', todo: 'W', users: 'N', 'data-hub': 'N',
  },
  TEAM_LEADER: {
    'control-tower': 'N', 'daily-exec': 'N', exec2: 'N', parts: 'N', '4m': 'N', rmpm: 'N', crm: 'N', 'inv-tower': 'N',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'N', 'shift-report': 'N',
    'team-leader': 'W', todo: 'N', users: 'N', 'data-hub': 'N',
  },
  HR_TEAM: {
    'control-tower': 'N', 'daily-exec': 'N', exec2: 'N', parts: 'N', '4m': 'N', rmpm: 'N', crm: 'N', 'inv-tower': 'N',
    'manpower-bio': 'W', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'N', 'shift-report': 'N',
    'team-leader': 'N', todo: 'N', users: 'N', 'data-hub': 'W',
  },
  PROCUREMENT_TEAM: {
    'control-tower': 'N', 'daily-exec': 'N', exec2: 'N', parts: 'N', '4m': 'N', rmpm: 'W', crm: 'N', 'inv-tower': 'W',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'N', 'shift-report': 'N',
    'team-leader': 'N', todo: 'N', users: 'N', 'data-hub': 'W',
  },
  EXECUTIVE_VIEWER: {
    'control-tower': 'R', 'daily-exec': 'R', exec2: 'R', parts: 'R', '4m': 'R', rmpm: 'R', crm: 'R', 'inv-tower': 'R',
    'manpower-bio': 'N', 'mp-calc': 'N', 'missing-price': 'N', 'daily-report': 'R', 'shift-report': 'R',
    'team-leader': 'N', todo: 'R', users: 'N', 'data-hub': 'N',
  },
};

export const DAILY_MD_ACTION_ROLES: Record<string, string[]> = {
  A1: ['DATA_ADMIN', 'PRODUCTION_PLANNER', 'PLANT_HEAD'],
  A2: ['DATA_ADMIN', 'PRODUCTION_PLANNER', 'PLANT_HEAD'],
  A3: ['DATA_ADMIN', 'PRODUCTION_PLANNER', 'PLANT_HEAD'],
  A4: ['DATA_ADMIN', 'PRODUCTION_COORDINATOR', 'MF_MANAGER', 'PLANT_HEAD', 'SHIFT_SUPERVISOR', 'TEAM_LEADER'],
  A5: ['DATA_ADMIN', 'PRODUCTION_COORDINATOR', 'MF_MANAGER', 'PLANT_HEAD', 'SHIFT_SUPERVISOR', 'TEAM_LEADER'],
  A6: ['DATA_ADMIN', 'PRODUCTION_COORDINATOR', 'MF_MANAGER', 'PLANT_HEAD'],
  A7: ['DATA_ADMIN', 'PLANT_HEAD'],
  A8: ['DATA_ADMIN', 'PLANT_HEAD'],
  A9: ['DATA_ADMIN', 'PRODUCTION_COORDINATOR', 'MF_MANAGER', 'PLANT_HEAD', 'HR_TEAM'],
  A10: ['DATA_ADMIN'],
};

const MIS_COCKPIT_ALIAS: Record<string, string> = {
  superadmin: 'DATA_ADMIN',
  admin: 'DATA_ADMIN',
  coordinator: 'DATA_ADMIN',
  data_admin: 'DATA_ADMIN',
  plant_head: 'PLANT_HEAD',
  operation_head: 'OPERATION_HEAD',
  demand_planner: 'PRODUCTION_PLANNER',
  production_planner: 'PRODUCTION_PLANNER',
  production_coordinator: 'PRODUCTION_COORDINATOR',
  mf_manager: 'MF_MANAGER',
  shift_supervisor: 'SHIFT_SUPERVISOR',
  team_leader: 'TEAM_LEADER',
  hr_team: 'HR_TEAM',
  procurement_team: 'PROCUREMENT_TEAM',
  operator: 'OPERATION_HEAD',
  executive_viewer: 'EXECUTIVE_VIEWER',
};

export function toMisRoleCode(rawRole?: string): string {
  const low = String(rawRole || '').trim().toLowerCase();
  if (!low || low === 'none') return 'NONE';
  return MIS_COCKPIT_ALIAS[low] || String(rawRole || '').trim().toUpperCase();
}

export function normalizeDailyMdMfToken(raw: unknown): string {
  const s = String(raw || '').trim();
  const up = s.toUpperCase();
  if (!up || up === 'ALL' || up === 'CENTRAL') return 'ALL';
  if (up === 'MF1' || up === 'M1' || up === 'MF-1') return 'MF1';
  if (up === 'MF2' || up === 'M2' || up === 'MF-2') return 'MF2';
  if (up === 'MF3' || up === 'M3' || up === 'MF-3') return 'MF3';
  if (up === 'MACHINING' || up === 'M/C' || up === 'MC' || up.includes('MACHINING')) return 'Machining';
  return s;
}

export function normalizeDailyMdMfList(rawMf?: unknown, rawMfs?: unknown): string[] {
  const items: unknown[] = Array.isArray(rawMfs)
    ? rawMfs
    : Array.isArray(rawMf)
      ? rawMf
      : String(rawMf || 'ALL').split(',');
  const out: string[] = [];
  for (const item of items) {
    const t = String(item || '').trim();
    if (!t) continue;
    const norm = normalizeDailyMdMfToken(t);
    if (norm === 'ALL') return ['ALL'];
    if (!out.includes(norm)) out.push(norm);
  }
  return out.length ? out : ['ALL'];
}

export function normalizeDailyMdShiftList(rawShift?: unknown, rawShifts?: unknown): string[] {
  const items: unknown[] = Array.isArray(rawShifts)
    ? rawShifts
    : Array.isArray(rawShift)
      ? rawShift
      : String(rawShift || 'ALL').split(',');
  const out: string[] = [];
  for (const item of items) {
    const up = String(item || '').trim().toUpperCase().replace(/^SHIFT\s+/, '');
    if (!up) continue;
    if (up === 'ALL' || up === 'ALL SHIFTS' || up === 'ALL_SHIFTS') return ['ALL'];
    if ((up === 'A' || up === 'B' || up === 'C') && !out.includes(up)) {
      out.push(up);
    }
  }
  if (out.length === 3) return ['ALL'];
  return out.length ? out : ['ALL'];
}

export function mfListMatches(scopeMf: unknown, targetMf: unknown): boolean {
  const scopeList = normalizeDailyMdMfList(scopeMf);
  if (scopeList.includes('ALL')) return true;
  const targetStr = String(targetMf || '').trim();
  if (!targetStr) return false;
  const targetList = normalizeDailyMdMfList(targetStr);
  if (targetList.includes('ALL')) return false;
  return targetList.some((t) => scopeList.includes(t));
}

export function shiftListMatches(scopeShift: unknown, targetShift: unknown): boolean {
  const scopeList = normalizeDailyMdShiftList(scopeShift);
  if (scopeList.includes('ALL')) return true;
  const targetStr = String(targetShift || '').trim().toUpperCase();
  if (!targetStr || targetStr === 'ALL') return false;
  const targetList = normalizeDailyMdShiftList(targetStr);
  if (targetList.includes('ALL')) return false;
  return targetList.some((t) => scopeList.includes(t));
}

export function getDailyMdViewAccess(
  role: string | undefined,
  tabId: string,
  serverTabs?: Record<string, string>,
): ViewAccessLevel {
  const misRole = toMisRoleCode(role);
  if (misRole === 'NONE') return 'N';
  if (serverTabs && typeof serverTabs[tabId] === 'string') {
    const sv = serverTabs[tabId].toUpperCase();
    if (sv === 'W' || sv === 'R' || sv === 'N') return sv;
  }
  const map = DAILY_MD_VIEW_ACCESS[misRole];
  if (!map) return tabId === 'team-leader' ? 'W' : 'N';
  return map[tabId] || 'N';
}

export function getDailyMdAllowedTabs(
  role: string | undefined,
  serverTabs?: Record<string, string>,
): string[] {
  return DAILY_MD_TAB_DEFS.map((t) => t.id).filter(
    (tabId) => getDailyMdViewAccess(role, tabId, serverTabs) !== 'N',
  );
}

export function canDailyMdAction(role: string | undefined, actionId: string): boolean {
  const misRole = toMisRoleCode(role);
  const allowed = DAILY_MD_ACTION_ROLES[actionId];
  return Array.isArray(allowed) && allowed.includes(misRole);
}

export function canDailyMdExport(role: string | undefined): boolean {
  const misRole = toMisRoleCode(role);
  return misRole === 'DATA_ADMIN' || misRole === 'PLANT_HEAD';
}
