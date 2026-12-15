import type { Kaizen } from '../../types';

export interface CftMember {
  id: string;
  name: string;
  role: string;
  department?: string;
}

export type CategoryKey = 'MF1' | 'MF2' | 'MF3' | 'Machining' | 'Quality' | 'Maintenance';

export interface CategoryConfig {
  key: CategoryKey;
  title: string;
  subtitle: string;
  winnerCount: number;
}

export interface SessionWinnerCategory {
  category: string;
  winners: { kaizen: any; score: number }[];
}

export interface CertificateData {
  categoryTitle: string;
  rankLabel: string;
  kaizenTitle: string;
  winnerName: string;
  minifactory: string;
  costSaveText: string;
  srNo: string;
  totalScore: number;
  month: string;
  year: string;
}

export const CATEGORY_CONFIGS: CategoryConfig[] = [
  { key: 'MF1', title: 'Minifactory 1 (MF1)', subtitle: 'Vacuum pump and sub-assemblies', winnerCount: 1 },
  { key: 'MF2', title: 'Minifactory 2 (MF2)', subtitle: 'EGR valve and power cell lines (2 winners)', winnerCount: 2 },
  { key: 'MF3', title: 'Minifactory 3 (MF3)', subtitle: 'Bypass valve and smart sensors', winnerCount: 1 },
  { key: 'Machining', title: 'Machining department', subtitle: 'CNC, milling, turning and tooling shop', winnerCount: 1 },
  { key: 'Quality', title: 'Quality department', subtitle: 'QA/QC, metrology and inspection benches', winnerCount: 1 },
  { key: 'Maintenance', title: 'Maintenance department', subtitle: 'Plant electrical, utilities and automation', winnerCount: 1 },
];

export const AVAILABLE_MONTHS = [
  'All Months', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const AVAILABLE_YEARS = ['2026', '2025', '2024'];

export function isFinalSubmittedKaizen(k: Partial<Kaizen> | any): boolean {
  if (!k) return false;
  if (k.isDraft === true || k.is_draft === true) return false;
  const s = String(k.status || '').trim().toLowerCase();
  if (s === 'draft' || s === 'save draft' || s === 'saved_draft' || s === 'saved draft') {
    return false;
  }
  const validStatuses = ['submitted', 'pending', 'approved', 'good point', 'good_point', 'closed', 'reviewed'];
  return validStatuses.includes(s);
}

export function mapSessionKaizen(k: any): Kaizen {
  return {
    id: String(k.id),
    srNo: k.srNo || k.sr_no,
    title: k.title,
    ideaBy: k.ideaBy || k.idea_by || k.created_by_name || 'Staff',
    department: k.area || k.location || '',
    minifactory: k.minifactory || k.mini_factory || '',
    location: k.location || '',
    area: k.area || '',
    machine: k.machine || '',
    month: k.month,
    costSave: Number(k.costSave || k.cost_save || 0),
    status: k.status,
    classification: k.classification,
    benefits: k.benefits || { p: false, q: false, c: false, d: false, s: false, m: false },
    category: k.category,
    problemBefore: k.problem_before || '',
    counterMeasureAfter: k.counter_measure_after || '',
    remark: k.remark || '',
    result: k.result || '',
    implementationDate: k.implementation_date || k.suggestion_date || '',
  } as unknown as Kaizen;
}

export function resolveKaizenCategory(k: Kaizen, overrides: Record<string, CategoryKey>): CategoryKey {
  if (overrides[k.id]) return overrides[k.id];
  if ((k as any).category) return (k as any).category as CategoryKey;

  const mf = ((k as any).miniFactory || k.minifactory || '').toUpperCase();
  const loc = (k.location || '').toLowerCase();
  const area = (k.area || '').toLowerCase();
  const machine = (k.machine || '').toLowerCase();

  if (mf.includes('MF1') || mf.includes('1') || area.includes('mf1') || loc.includes('pune')) return 'MF1';
  if (mf.includes('MF2') || mf.includes('2') || area.includes('egr') || area.includes('mf2')) return 'MF2';
  if (mf.includes('MF3') || mf.includes('3') || area.includes('bpv') || area.includes('mf3')) return 'MF3';
  if (mf.includes('MACHIN') || area.includes('machin') || machine.includes('cnc') || machine.includes('grind') || machine.includes('mill')) return 'Machining';
  if (mf.includes('QUAL') || area.includes('qual') || area.includes('cmm') || loc.includes('metrology') || k.classification === 'Good Point') return 'Quality';
  if (mf.includes('MAINT') || area.includes('maint') || area.includes('utilit') || machine.includes('conduit') || machine.includes('blower')) return 'Maintenance';

  return 'MF1';
}
