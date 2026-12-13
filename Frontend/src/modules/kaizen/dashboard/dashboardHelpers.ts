import { Kaizen } from '../../../types';

export interface Pre2026HistoricalRow {
  year: string;
  totalImplemented: number;
  activeEmployees: number;
  perEmployee: number;
  costSavedINR: number;
  mf1Count: number;
  mf2Count: number;
  mf3Count: number;
  machiningCount: number;
  maintenanceCount: number;
  qualityCount: number;
  topContributor: string;
}

export const STORAGE_KEY_PRE2026 = 'sfc_kaizen_pre2026_baseline_v1';

export const DEFAULT_PRE2026_BASELINE: Pre2026HistoricalRow[] = [
  {
    year: '2021',
    totalImplemented: 120,
    activeEmployees: 185,
    perEmployee: 0.65,
    costSavedINR: 1850000,
    mf1Count: 38,
    mf2Count: 30,
    mf3Count: 22,
    machiningCount: 14,
    maintenanceCount: 8,
    qualityCount: 8,
    topContributor: 'Ramesh Kumar'
  },
  {
    year: '2022',
    totalImplemented: 165,
    activeEmployees: 194,
    perEmployee: 0.85,
    costSavedINR: 2420000,
    mf1Count: 52,
    mf2Count: 40,
    mf3Count: 31,
    machiningCount: 20,
    maintenanceCount: 12,
    qualityCount: 10,
    topContributor: 'Vikram Singh'
  },
  {
    year: '2023',
    totalImplemented: 210,
    activeEmployees: 191,
    perEmployee: 1.10,
    costSavedINR: 3180000,
    mf1Count: 68,
    mf2Count: 52,
    mf3Count: 38,
    machiningCount: 26,
    maintenanceCount: 14,
    qualityCount: 12,
    topContributor: 'Suresh Nair'
  },
  {
    year: '2024',
    totalImplemented: 268,
    activeEmployees: 199,
    perEmployee: 1.35,
    costSavedINR: 4250000,
    mf1Count: 86,
    mf2Count: 66,
    mf3Count: 48,
    machiningCount: 34,
    maintenanceCount: 18,
    qualityCount: 16,
    topContributor: 'Ramesh Kumar'
  },
  {
    year: '2025',
    totalImplemented: 312,
    activeEmployees: 197,
    perEmployee: 1.58,
    costSavedINR: 5190000,
    mf1Count: 98,
    mf2Count: 78,
    mf3Count: 56,
    machiningCount: 40,
    maintenanceCount: 22,
    qualityCount: 18,
    topContributor: 'Anil Jadhav'
  }
];

export function cleanEmployeeName(rawName: string | undefined): string {
  if (!rawName || typeof rawName !== 'string') return 'Shopfloor Contributor';
  return rawName.split('(')[0].split('/')[0].trim() || 'Shopfloor Contributor';
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function getKaizenYear(k: Kaizen): number {
  if (k.suggestionDate) {
    const y = parseInt(k.suggestionDate.substring(0, 4), 10);
    if (!isNaN(y) && y >= 2000 && y <= 2100) return y;
    const d = new Date(k.suggestionDate);
    if (!isNaN(d.getFullYear())) return d.getFullYear();
  }
  if (k.implementedDate) {
    const y = parseInt(k.implementedDate.substring(0, 4), 10);
    if (!isNaN(y) && y >= 2000 && y <= 2100) return y;
  }
  return 2026;
}

export function getKaizenMonth(k: Kaizen): string {
  if (k.month && k.month.trim()) {
    const m = k.month.trim();
    const match = MONTH_NAMES.find(name => name.toLowerCase().startsWith(m.toLowerCase().substring(0, 3)));
    if (match) return match;
    return m;
  }
  if (k.suggestionDate) {
    const d = new Date(k.suggestionDate);
    if (!isNaN(d.getTime())) {
      return MONTH_NAMES[d.getMonth()];
    }
  }
  return 'July';
}

export function normalizeDepartment(raw: string | undefined): string {
  if (!raw) return 'MF1';
  const clean = raw.trim();
  const lower = clean.toLowerCase();
  if (lower === 'mf1' || lower === 'mf 1' || lower.includes('minifactory 1')) return 'MF1';
  if (lower === 'mf2' || lower === 'mf 2' || lower.includes('minifactory 2')) return 'MF2';
  if (lower === 'mf3' || lower === 'mf 3' || lower.includes('minifactory 3')) return 'MF3';
  if (lower === 'machining' || lower === 'mc' || lower === 'm/c') return 'Machining';
  if (lower === 'maintenance' || lower === 'maint') return 'Maintenance';
  if (lower === 'quality' || lower === 'qa' || lower === 'qc') return 'Quality';
  return clean;
}

export function isClosedKaizen(k: Kaizen): boolean {
  const raw = (k.rawStatus || k.status || '').toLowerCase().trim();
  return (
    k.status === 'Approved' ||
    k.status === 'Good Point' ||
    k.status === 'Closed' ||
    raw === 'approved' ||
    raw === 'good_point' ||
    raw === 'closed'
  );
}

export function normalizeKaizenRecord(k: any): Kaizen {
  const rawStatus = (k.rawStatus || k.status || '').toLowerCase().trim();
  let normalizedStatus: Kaizen['status'] = 'Pending';
  if (rawStatus === 'draft') normalizedStatus = 'Draft';
  else if (rawStatus === 'closed') normalizedStatus = 'Closed';
  else if (rawStatus === 'approved') normalizedStatus = 'Approved';
  else if (rawStatus === 'good_point' || rawStatus === 'good point') normalizedStatus = 'Good Point';
  else if (rawStatus === 'rejected') normalizedStatus = 'Rejected';
  else normalizedStatus = 'Pending';

  const rawClass = (k.classification || '').toLowerCase().trim();
  let normalizedClass: 'Kaizen' | 'Good Point' | 'Pending' | 'None' = 'Pending';
  if (rawClass === 'kaizen') normalizedClass = 'Kaizen';
  else if (rawClass === 'good_point' || rawClass === 'good point') normalizedClass = 'Good Point';
  else if (rawClass === 'none') normalizedClass = 'None';
  else normalizedClass = 'Pending';

  const rawB = k.benefits || {};
  const normalizedBenefits = {
    p: Boolean(rawB.p ?? rawB.productivity),
    q: Boolean(rawB.q ?? rawB.quality),
    c: Boolean(rawB.c ?? rawB.cost),
    d: Boolean(rawB.d ?? rawB.delivery),
    s: Boolean(rawB.s ?? rawB.safety),
    m: Boolean(rawB.m ?? rawB.morale),
  };

  const costVal = typeof k.costSave === 'number'
    ? k.costSave
    : typeof k.costSave === 'string'
    ? parseFloat(k.costSave) || 0
    : typeof k.cost_save === 'number'
    ? k.cost_save
    : parseFloat(k.cost_save) || 0;

  return {
    ...k,
    id: String(k.id || Math.random()),
    title: k.title || '',
    srNo: k.srNo || k.sr_no || `KZ-${k.id}`,
    month: k.month || 'July',
    suggestionDate: k.suggestionDate || k.suggestion_date || '',
    problemBefore: k.problemBefore || k.problem_before || '',
    counterMeasureAfter: k.counterMeasureAfter || k.counter_measure_after || '',
    result: k.result || '',
    remark: k.remark || '',
    status: normalizedStatus,
    classification: normalizedClass,
    benefits: normalizedBenefits,
    costSave: costVal,
    area: k.area || '',
    minifactory: normalizeDepartment(k.miniFactory || k.minifactory || k.mini_factory),
    location: k.location || '',
    machine: k.machine || '',
    ideaBy: k.ideaBy || k.idea_by || '',
    implementedBy: k.implementedBy || k.implemented_by || '',
    preparedBy: k.preparedBy || k.prepared_by || '',
    approvedBy: k.approvedBy || k.approved_by || '',
    verifiedBy: k.verifiedByName || k.verified_by_name || k.verifiedBy || '',
    implementedDate: k.implementationDate || k.implementation_date || k.implementedDate || '',
    closingTargetDate: k.closingTargetDate || k.closing_target_date || '',
    photoBeforeUrl: k.photoBeforeUrl || k.photo_before_url || null,
    photoAfterUrl: k.photoAfterUrl || k.photo_after_url || null,
    createdAt: k.createdAt || k.created_at || new Date().toISOString(),
    impactAssessment: k.impactAssessment || k.impact_assessment,
  };
}
