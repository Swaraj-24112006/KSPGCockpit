import React from 'react';
import { Lightbulb, Compass, Sparkles, Flag, ShieldAlert } from 'lucide-react';
import { formatIndianRupeesCompact } from '../../utils';

export interface SfcAppDef {
  id: 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety';
  name: string;
  category: 'improvement' | 'problem-solving' | 'quality' | 'safety' | 'standards';
  categoryLabel: string;
  badge: string;
  theme: {
    border: string;
    shadow: string;
    hoverShadow: string;
    hudBorder: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    pingBg: string;
    iconBg: string;
    iconText: string;
    iconBorder: string;
    iconHoverBg: string;
    gradient: string;
    gradientHover: string;
    btnShadow: string;
  };
  icon: React.ElementType;
  description: string;
  pills: Array<{ label: string; dotColor: string }>;
  launchLabel: string;
}

export interface SfcMetricsSummary {
  totalKaizenSavings: number;
  approvedKaizens: number;
  pendingKaizens: number;
  kaizensCount: number;
  activePpsrCount: number;
  avgFiveSScore: number;
  fiveSAuditsCount: number;
  redFlagsCount: number;
  openRedFlagsCount: number;
  closedRedFlagsCount: number;
  openSafetyCount: number;
}

export function buildSfcApps(m: SfcMetricsSummary): SfcAppDef[] {
  return [
    {
      id: 'kaizen',
      name: 'Kaizen Continuous Improvement',
      category: 'improvement',
      categoryLabel: 'Continuous Improvement & ROI',
      badge: 'ACTIVE MODULE • READY',
      theme: {
        border: 'border-emerald-500',
        shadow: 'shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(16,185,129,0.25)]',
        hoverShadow: 'hover:shadow-[0_20px_60px_rgba(16,185,129,0.35)]',
        hudBorder: 'border-emerald-500',
        badgeBg: 'bg-emerald-500/15',
        badgeText: 'text-emerald-400',
        badgeBorder: 'border-emerald-500/30',
        pingBg: 'bg-emerald-400',
        iconBg: 'bg-emerald-500/20',
        iconText: 'text-emerald-400',
        iconBorder: 'border-emerald-500/30',
        iconHoverBg: 'group-hover:bg-emerald-500',
        gradient: 'from-emerald-500 to-emerald-600',
        gradientHover: 'hover:from-emerald-600 hover:to-emerald-700',
        btnShadow: 'shadow-emerald-500/30',
      },
      icon: Lightbulb,
      description:
        'Systematic employee suggestion scheme, P-Q-C-D-S-M benefit assessments, multi-tier committee review boards, verified financial ROI auditing, and A3 presentation mode.',
      pills: [
        { label: `Savings: ${formatIndianRupeesCompact(m.totalKaizenSavings)}`, dotColor: 'bg-emerald-400' },
        { label: `Approved: ${m.approvedKaizens} (${m.pendingKaizens} pend)`, dotColor: 'bg-sky-400' },
        { label: `Total Suggestions: ${m.kaizensCount}`, dotColor: 'bg-indigo-400' },
        { label: 'P-Q-C-D-S-M Matrix', dotColor: 'bg-amber-400' },
      ],
      launchLabel: 'LAUNCH KAIZEN SEQUENCE',
    },
    {
      id: 'ppsr',
      name: 'PPSR Root Cause Solver',
      category: 'problem-solving',
      categoryLabel: 'Root Cause & 8D Problem Solving',
      badge: 'ACTIVE MODULE • READY',
      theme: {
        border: 'border-violet-500',
        shadow: 'shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(139,92,246,0.25)]',
        hoverShadow: 'hover:shadow-[0_20px_60px_rgba(139,92,246,0.35)]',
        hudBorder: 'border-violet-500',
        badgeBg: 'bg-violet-500/15',
        badgeText: 'text-violet-400',
        badgeBorder: 'border-violet-500/30',
        pingBg: 'bg-violet-400',
        iconBg: 'bg-violet-500/20',
        iconText: 'text-violet-400',
        iconBorder: 'border-violet-500/30',
        iconHoverBg: 'group-hover:bg-violet-500',
        gradient: 'from-violet-500 to-indigo-600',
        gradientHover: 'hover:from-violet-600 hover:to-indigo-700',
        btnShadow: 'shadow-violet-500/30',
      },
      icon: Compass,
      description:
        'Practical Problem Solving Reports utilizing 5-Whys root cause analysis, Ishikawa fishbone diagrams, containment protocols, standard worksheet updates, and 8D compliance.',
      pills: [
        { label: `Active Reports: ${m.activePpsrCount}`, dotColor: 'bg-violet-400' },
        { label: '8D Compliant Engine', dotColor: 'bg-emerald-400' },
        { label: '5-Whys & Fishbone', dotColor: 'bg-sky-400' },
        { label: 'Committee Review Board', dotColor: 'bg-amber-400' },
      ],
      launchLabel: 'LAUNCH PPSR SEQUENCE',
    },
    {
      id: 'fives',
      name: '5S Workplace Audit & Standards',
      category: 'standards',
      categoryLabel: 'Workplace Discipline & Standards',
      badge: 'ACTIVE MODULE • READY',
      theme: {
        border: 'border-sky-500',
        shadow: 'shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(14,165,233,0.25)]',
        hoverShadow: 'hover:shadow-[0_20px_60px_rgba(14,165,233,0.35)]',
        hudBorder: 'border-sky-500',
        badgeBg: 'bg-sky-500/15',
        badgeText: 'text-sky-400',
        badgeBorder: 'border-sky-500/30',
        pingBg: 'bg-sky-400',
        iconBg: 'bg-sky-500/20',
        iconText: 'text-sky-400',
        iconBorder: 'border-sky-500/30',
        iconHoverBg: 'group-hover:bg-sky-500',
        gradient: 'from-sky-500 to-blue-600',
        gradientHover: 'hover:from-sky-600 hover:to-blue-700',
        btnShadow: 'shadow-sky-500/30',
      },
      icon: Sparkles,
      description:
        'Digital workplace audit execution across Sort, Set In Order, Shine, Standardize, and Sustain. Features automated scoring, photo evidence, radar benchmarks, and regression prevention.',
      pills: [
        { label: `Avg Score: ${m.avgFiveSScore}%`, dotColor: m.avgFiveSScore >= 80 ? 'bg-emerald-400' : 'bg-amber-400' },
        { label: `Audits: ${m.fiveSAuditsCount}`, dotColor: 'bg-sky-400' },
        { label: '5S Radar Metrics', dotColor: 'bg-indigo-400' },
        { label: 'Zone Inspections', dotColor: 'bg-emerald-400' },
      ],
      launchLabel: 'LAUNCH 5S SEQUENCE',
    },
    {
      id: 'redflag',
      name: 'Red Flag Quality System',
      category: 'quality',
      categoryLabel: 'QA & Process Stop Alerts',
      badge: 'ACTIVE MODULE • READY',
      theme: {
        border: 'border-rose-500',
        shadow: 'shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(244,63,94,0.25)]',
        hoverShadow: 'hover:shadow-[0_20px_60px_rgba(244,63,94,0.35)]',
        hudBorder: 'border-rose-500',
        badgeBg: 'bg-rose-500/15',
        badgeText: 'text-rose-400',
        badgeBorder: 'border-rose-500/30',
        pingBg: 'bg-rose-400',
        iconBg: 'bg-rose-500/20',
        iconText: 'text-rose-400',
        iconBorder: 'border-rose-500/30',
        iconHoverBg: 'group-hover:bg-rose-500',
        gradient: 'from-rose-500 to-rose-600',
        gradientHover: 'hover:from-rose-600 hover:to-rose-700',
        btnShadow: 'shadow-rose-500/30',
      },
      icon: Flag,
      description:
        'Immediate shopfloor alert escalation for line stoppages, critical quality defects, and process drifts. Includes immediate containment verification and permanent closure tracking.',
      pills: [
        { label: `Total Alerts: ${m.redFlagsCount}`, dotColor: 'bg-sky-400' },
        { label: `Open Alerts: ${m.openRedFlagsCount}`, dotColor: m.openRedFlagsCount > 0 ? 'bg-rose-400' : 'bg-slate-400' },
        { label: `Resolved: ${m.closedRedFlagsCount}`, dotColor: 'bg-emerald-400' },
        { label: 'Emergency Containment', dotColor: 'bg-amber-400' },
      ],
      launchLabel: 'LAUNCH RED FLAG SEQUENCE',
    },
    {
      id: 'safety',
      name: 'Safety & Near-Miss Incident Tracker',
      category: 'safety',
      categoryLabel: 'EHS & Zero Harm Discipline',
      badge: 'ACTIVE MODULE • READY',
      theme: {
        border: 'border-amber-500',
        shadow: 'shadow-[0_16px_50px_rgba(14,22,38,0.8),0_0_35px_rgba(245,158,11,0.25)]',
        hoverShadow: 'hover:shadow-[0_20px_60px_rgba(245,158,11,0.35)]',
        hudBorder: 'border-amber-500',
        badgeBg: 'bg-amber-500/15',
        badgeText: 'text-amber-400',
        badgeBorder: 'border-amber-500/30',
        pingBg: 'bg-amber-400',
        iconBg: 'bg-amber-500/20',
        iconText: 'text-amber-400',
        iconBorder: 'border-amber-500/30',
        iconHoverBg: 'group-hover:bg-amber-500',
        gradient: 'from-amber-500 to-amber-600',
        gradientHover: 'hover:from-amber-600 hover:to-amber-700',
        btnShadow: 'shadow-amber-500/30',
      },
      icon: ShieldAlert,
      description:
        'Comprehensive EHS hazard reporting for unsafe acts and unsafe conditions. Tracks root-cause CAPA assignments, risk severity ratings, and plant-wide zero-injury streak milestones.',
      pills: [
        { label: `Open Hazards: ${m.openSafetyCount}`, dotColor: m.openSafetyCount > 0 ? 'bg-amber-400' : 'bg-emerald-400' },
        { label: 'Streak: 142 Days Safe', dotColor: 'bg-emerald-400' },
        { label: 'Near-Miss Logging', dotColor: 'bg-sky-400' },
        { label: 'CAPA Verification', dotColor: 'bg-indigo-400' },
      ],
      launchLabel: 'LAUNCH SAFETY SEQUENCE',
    },
  ];
}
