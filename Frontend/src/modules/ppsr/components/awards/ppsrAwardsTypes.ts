import { PpsrReport } from '../../../../types';

export interface PpsrCftMember {
  id: string;
  name: string;
  role: string;
  department?: string;
}

export type PpsrCategoryKey = 'Overall' | 'RedX' | 'CostFTQ' | 'MF1' | 'MF2' | 'MF3' | 'Machining' | 'Quality';

export interface PpsrCertificateModalData {
  categoryTitle: string;
  rankLabel: string;
  ppsrTitle: string;
  winnerName: string;
  departmentLocation: string;
  costSaveText: string;
  ticketId: string;
  rootCause: string;
  totalScore: number;
  month: string;
  year: string;
}

export const AVAILABLE_MONTHS = ['All', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const AVAILABLE_YEARS = ['2026', '2025', '2024'];

export const PPSR_CATEGORY_CONFIGS: {
  key: PpsrCategoryKey;
  title: string;
  subtitle: string;
  winnerCount: number;
}[] = [
  {
    key: 'Overall',
    title: 'PPSR of the month (overall winner)',
    subtitle: 'Highest aggregate CFT score for 8D / 5-Why root cause & containment',
    winnerCount: 1,
  },
  {
    key: 'RedX',
    title: 'Best root cause isolation (Red X)',
    subtitle: 'Shainin PSQ swap analysis & physical root cause proof',
    winnerCount: 1,
  },
  {
    key: 'CostFTQ',
    title: 'Highest FTQ & cost savings',
    subtitle: 'Scrap reduction & direct financial benefit',
    winnerCount: 1,
  },
  {
    key: 'MF1',
    title: 'Minifactory 1 (MF1) winner',
    subtitle: 'Vacuum pump & high pressure assembly lines',
    winnerCount: 1,
  },
  {
    key: 'MF2',
    title: 'Minifactory 2 (MF2) winner',
    subtitle: 'EGR valve & actuator lines',
    winnerCount: 1,
  },
  {
    key: 'MF3',
    title: 'Minifactory 3 (MF3) winner',
    subtitle: 'Bypass valve & smart sensor assembly',
    winnerCount: 1,
  },
  {
    key: 'Machining',
    title: 'Machining & quality dept winner',
    subtitle: 'CNC, grinding, CMM & in-process inspection stations',
    winnerCount: 1,
  }
];

export function getPpsrAwardCategory(p: PpsrReport): PpsrCategoryKey {
  const line = (p.lineStation || '').toLowerCase();
  const prod = (p.productComponent || '').toLowerCase();
  const title = (p.title || '').toLowerCase();

  if (line.includes('mf1') || line.includes('vacuum') || prod.includes('fuel pump') || prod.includes('vacuum')) return 'MF1';
  if (line.includes('mf2') || line.includes('egr') || prod.includes('egr') || title.includes('egr')) return 'MF2';
  if (line.includes('mf3') || line.includes('bpv') || prod.includes('sensor') || title.includes('valve')) return 'MF3';
  if (line.includes('machin') || line.includes('cnc') || line.includes('quality') || line.includes('cmm')) return 'Machining';
  return 'MF1';
}
