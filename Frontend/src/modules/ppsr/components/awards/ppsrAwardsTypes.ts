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
    badgeBg: string;
}[] = [
    {
        key: 'Overall',
        title: 'PPSR of the Month (Overall Winner)',
        subtitle: 'Highest aggregate CFT score for rigorous 8D/5-Why root cause & containment',
        winnerCount: 1,
        badgeBg: 'from-amber-500 to-yellow-600 border-amber-400 text-slate-950'
    },
    {
        key: 'RedX',
        title: 'Best Root Cause Isolation (Red X Award)',
        subtitle: 'Excellence in Shainin PSQ swap analysis & physical root cause proof',
        winnerCount: 1,
        badgeBg: 'from-rose-600 to-red-700 border-rose-400 text-white'
    },
    {
        key: 'CostFTQ',
        title: 'Highest FTQ & Cost Savings PPSR',
        subtitle: 'Greatest scrap reduction & direct financial benefit',
        winnerCount: 1,
        badgeBg: 'from-emerald-600 to-teal-700 border-emerald-400 text-white'
    },
    {
        key: 'MF1',
        title: 'Minifactory 1 (MF1) Winner',
        subtitle: 'Vacuum Pump & High Pressure Assembly Lines',
        winnerCount: 1,
        badgeBg: 'from-blue-600 to-indigo-700 border-blue-400 text-white'
    },
    {
        key: 'MF2',
        title: 'Minifactory 2 (MF2) Winner',
        subtitle: 'EGR Valve & Actuator Lines',
        winnerCount: 1,
        badgeBg: 'from-violet-600 to-purple-700 border-purple-400 text-white'
    },
    {
        key: 'MF3',
        title: 'Minifactory 3 (MF3) Winner',
        subtitle: 'Bypass Valve & Smart Sensor Assembly',
        winnerCount: 1,
        badgeBg: 'from-cyan-600 to-sky-700 border-cyan-400 text-white'
    },
    {
        key: 'Machining',
        title: 'Machining & Quality Dept Winner',
        subtitle: 'CNC, Grinding, CMM & In-process Inspection Stations',
        winnerCount: 1,
        badgeBg: 'from-orange-500 to-amber-600 border-amber-400 text-slate-950'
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
