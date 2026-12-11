import { PpsrReport } from '../../../../types';

export interface Pre2026PpsrHistoricalRow {
  year: string;
  totalClosed: number;
  activeLeaders: number;
  avgResidualDefectPct: number;
  costSavedINR: number;
  chassisCount: number;
  weldingCount: number;
  paintAssemblyCount: number;
  machiningCount: number;
  repeatCasesEliminated: number;
  topProblemSolver: string;
}

export const STORAGE_KEY_PPSR_PRE2026 = 'sfc_ppsr_pre2026_baseline_v1';

export const DEFAULT_PPSR_PRE2026_BASELINE: Pre2026PpsrHistoricalRow[] = [
  {
    year: '2021',
    totalClosed: 28,
    activeLeaders: 14,
    avgResidualDefectPct: 1.45,
    costSavedINR: 3250000,
    chassisCount: 10,
    weldingCount: 8,
    paintAssemblyCount: 6,
    machiningCount: 4,
    repeatCasesEliminated: 9,
    topProblemSolver: 'Sunita Rao'
  },
  {
    year: '2022',
    totalClosed: 39,
    activeLeaders: 18,
    avgResidualDefectPct: 1.12,
    costSavedINR: 4680000,
    chassisCount: 14,
    weldingCount: 11,
    paintAssemblyCount: 9,
    machiningCount: 5,
    repeatCasesEliminated: 14,
    topProblemSolver: 'Arjun Mehra'
  },
  {
    year: '2023',
    totalClosed: 52,
    activeLeaders: 22,
    avgResidualDefectPct: 0.84,
    costSavedINR: 6420000,
    chassisCount: 18,
    weldingCount: 15,
    paintAssemblyCount: 12,
    machiningCount: 7,
    repeatCasesEliminated: 21,
    topProblemSolver: 'Sunita Rao'
  },
  {
    year: '2024',
    totalClosed: 68,
    activeLeaders: 26,
    avgResidualDefectPct: 0.58,
    costSavedINR: 8350000,
    chassisCount: 24,
    weldingCount: 19,
    paintAssemblyCount: 16,
    machiningCount: 9,
    repeatCasesEliminated: 29,
    topProblemSolver: 'Rajesh Patil'
  },
  {
    year: '2025',
    totalClosed: 84,
    activeLeaders: 30,
    avgResidualDefectPct: 0.42,
    costSavedINR: 10850000,
    chassisCount: 30,
    weldingCount: 24,
    paintAssemblyCount: 19,
    machiningCount: 11,
    repeatCasesEliminated: 38,
    topProblemSolver: 'Sunita Rao'
  }
];

export const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function parseOptionalNumber(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const num = Number(val);
  return Number.isFinite(num) ? num : undefined;
}

export function normalizePpsrRecord(p: any): PpsrReport {
  return {
    ...p,
    id: String(p.id || ''),
    ppsrNo: p.ppsrNo || p.ppsr_no || '',
    title: p.title || '',
    problemStatement: p.problemStatement || p.problem_statement || '',
    rootCauseAnalysis: p.rootCauseAnalysis || p.root_cause_analysis || '',
    containmentAction:
      p.containmentAction ||
      (p.containment_actions && p.containment_actions[0]?.action) ||
      (p.containmentActionsList && p.containmentActionsList[0]?.action) ||
      '',
    permanentCorrectiveAction:
      p.permanentCorrectiveAction ||
      (p.corrective_actions && p.corrective_actions[0]?.measure) ||
      (p.correctiveActionsList && p.correctiveActionsList[0]?.measure) ||
      '',
    validationCheck: p.validationCheck || p.effectiveness_evidence || p.effectivenessEvidence || '',
    status: p.status || 'Open',
    targetDate: p.targetDate || p.target_date || '',
    openingDate: p.openingDate || p.opening_date || '',
    closingDate: p.closingDate || p.closing_date || '',
    leadOwner: p.leadOwner || p.lead_owner || '',
    createdAt: p.createdAt || p.created_at || new Date().toISOString(),
    updatedAt: p.updatedAt || p.updated_at || '',
    projectLeader: p.projectLeader || p.project_leader || p.leadOwner || p.lead_owner || '',
    teamMembers: p.teamMembers || p.team_members || '',
    plant: p.plant || '',
    lineStation: p.lineStation || p.line_station || '',
    productComponent: p.productComponent || p.product_component || '',
    amountDefects: p.amountDefects || p.amount_defects || '',
    discoveredOn: p.discoveredOn || p.discovered_on || '',
    discoveredBy: p.discoveredBy || p.discovered_by || '',
    repeatCase: p.repeatCase || p.repeat_case || 'no',
    ishikawa: p.ishikawa || p.fishbone || {},
    ishikawaRootCauses: p.ishikawaRootCauses || p.ishikawa_root_causes || [],
    containmentActionsList: p.containmentActionsList || p.containment_actions || [],
    correctiveActionsList: p.correctiveActionsList || p.corrective_actions || [],
    standardizationList: p.standardizationList || p.standardization_items || [],
    readAcrossList: p.readAcrossList || p.read_across_items || [],
    readAcrossExplanation: p.readAcrossExplanation || p.read_across_explanation || '',
    completionSignatures: p.completionSignatures || p.completion_signatures || {},
    jiraNumber: p.jiraNumber || p.jira_number || '',
    week: p.week || '',
    coach: p.coach || '',
    cft: p.cft || '',
    stdStatusMF: p.stdStatusMF || p.std_status_mf || 'Pending',
    stdDate: p.stdDate || p.std_date || '',
    effDaysStd: p.effDaysStd ?? p.eff_days_std ?? undefined,
    responsibility: p.responsibility || '',
    ppsrEndDate: p.ppsrEndDate || p.ppsr_end_date || '',
    effDaysClosePpsr: p.effDaysClosePpsr ?? p.eff_days_close_ppsr ?? undefined,
    prodQtyBefore: parseOptionalNumber(p.prodQtyBefore ?? p.prod_qty_before),
    rejectedQtyBefore: parseOptionalNumber(p.rejectedQtyBefore ?? p.rejected_qty_before),
    pctBefore: parseOptionalNumber(p.pctBefore ?? p.pct_before),
    prodQtyAfter: parseOptionalNumber(p.prodQtyAfter ?? p.prod_qty_after),
    rejectedQtyAfter: parseOptionalNumber(p.rejectedQtyAfter ?? p.rejected_qty_after),
    pctAfter: parseOptionalNumber(p.pctAfter ?? p.pct_after),
    effectivityText: p.effectivityText || p.effectivity_text || '',
    custDemandQtyMonth: parseOptionalNumber(p.custDemandQtyMonth ?? p.cust_demand_qty_month),
    custDemandQtyAnnum: parseOptionalNumber(p.custDemandQtyAnnum ?? p.cust_demand_qty_annum),
    perSetRejectionCost: parseOptionalNumber(p.perSetRejectionCost ?? p.per_set_rejection_cost),
    costSavePerMonth: parseOptionalNumber(p.costSavePerMonth ?? p.cost_save_per_month),
    costSavePerAnnum: parseOptionalNumber(p.costSavePerAnnum ?? p.cost_save_per_annum),
    remarks: p.remarks || '',
    committeeDecision: p.committeeDecision || p.committee_decision || 'In Review',
    committeeDecisionDate: p.committeeDecisionDate || p.committee_decision_date || '',
    steeringCommitteeSign: p.steeringCommitteeSign || p.steering_committee_sign || '',
  };
}

export function cleanLeaderName(rawName?: string): string {
  if (!rawName || typeof rawName !== 'string') return 'Unassigned';
  const cleaned = rawName.split('(')[0].split('/')[0].replace(/\s+/g, ' ').trim();
  return cleaned || 'Unassigned';
}

export function shortPlantName(rawPlant?: string): string {
  if (!rawPlant || !rawPlant.trim()) return 'Unassigned';
  const clean = rawPlant.replace(/\s+/g, ' ').trim();
  const lower = clean.toLowerCase();
  if (lower.includes('chassis')) return 'Pune Chassis';
  if (lower.includes('welding')) return 'Pune Welding';
  if (lower.includes('pune assembly') || lower.includes('paint')) return 'Pune Assembly';
  if (lower.includes('takwe')) return 'Takwe Pune';
  if (lower.includes('hosur')) return 'Hosur Plant';
  if (lower.includes('chennai')) return 'Chennai Plant';
  return clean;
}

export function getReportYear(r: PpsrReport): number {
  const candidates = [r.discoveredOn, r.createdAt];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const yr = parseInt(raw.substring(0, 4), 10);
    if (!isNaN(yr) && yr >= 2000 && yr <= 2100) return yr;
    const d = new Date(raw);
    if (!isNaN(d.getFullYear()) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100) {
      return d.getFullYear();
    }
  }
  return new Date().getFullYear();
}

export function parseDateYearMonth(raw?: string): { year: number; month: number } | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const year = parseInt(trimmed.slice(0, 4), 10);
    const month = parseInt(trimmed.slice(5, 7), 10) - 1;
    if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
      return { year, month };
    }
    return null;
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const year = parsed.getFullYear();
    const month = parsed.getMonth();
    if (year >= 2000 && year <= 2100 && month >= 0 && month <= 11) {
      return { year, month };
    }
  }
  return null;
}

export function getEffectiveOpeningDateStr(r: PpsrReport): string {
  return r.openingDate || r.createdAt || r.discoveredOn || '';
}

export function getEffectiveClosingDateStr(r: PpsrReport): string {
  if (r.status !== 'Closed') return '';
  return r.closingDate || r.committeeDecisionDate || r.ppsrEndDate || r.updatedAt || '';
}

export function formatShortDateLabel(raw?: string): string {
  if (!raw || typeof raw !== 'string') return 'â€”';
  const trimmed = raw.trim();
  if (!trimmed) return 'â€”';
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return 'â€”';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getReportSavings(r: PpsrReport): number {
  const annum = Number(r.costSavePerAnnum);
  if (Number.isFinite(annum) && annum > 0) return annum;
  const month = Number(r.costSavePerMonth);
  if (Number.isFinite(month) && month > 0) return month * 12;
  return 0;
}

export function has6MCategory(r: PpsrReport, catKey: string): boolean {
  const ish = ((r.ishikawa || (r as any).fishbone || {}) as Record<string, unknown>);
  const aliasMap: Record<string, string[]> = {
    Man: ['man'],
    Machine: ['machine'],
    Material: ['material'],
    Method: ['methods', 'method'],
    Milieu: ['milieu', 'environment'],
    Measure: ['measurement', 'measurements'],
  };
  const keys = aliasMap[catKey] || [];

  for (const k of keys) {
    const arr = ish[k];
    if (Array.isArray(arr) && arr.some(item => typeof item === 'string' && item.trim().length > 0)) {
      return true;
    }
  }

  if (Array.isArray(r.ishikawaRootCauses)) {
    return r.ishikawaRootCauses.some(rc => {
      if (!rc || typeof rc !== 'object') return false;
      const cat = String(rc.category || '').toLowerCase().trim();
      const text = String(rc.text || '').trim();
      return keys.includes(cat) && text.length > 0;
    });
  }

  return false;
}
