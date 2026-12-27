import type { LucideIcon } from 'lucide-react';
import { ClipboardCheck, Compass, Flag, Lightbulb, ShieldAlert } from 'lucide-react';
import { formatIndianRupeesCompact } from '../../utils';
import type { BadgeTone } from '../../ui';

export interface SfcAppDef {
  id: 'kaizen' | 'ppsr' | 'fives' | 'redflag' | 'safety';
  name: string;
  categoryLabel: string;
  stripe?: 'ok' | 'warn' | 'danger' | 'brand';
  statusLabel: string;
  statusTone: BadgeTone;
  icon: LucideIcon;
  description: string;
  metrics: Array<{ label: string; value: string }>;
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
      name: 'Kaizen continuous improvement',
      categoryLabel: 'Continuous improvement and ROI',
      stripe: 'ok',
      statusLabel: 'Active',
      statusTone: 'ok',
      icon: Lightbulb,
      description:
        'Employee suggestion scheme, PQCDSM benefit assessments, committee review boards, verified ROI auditing, and A3 presentation mode.',
      metrics: [
        { label: 'Verified savings', value: formatIndianRupeesCompact(m.totalKaizenSavings) },
        { label: 'Approved / Pending', value: `${m.approvedKaizens} / ${m.pendingKaizens}` },
        { label: 'Total sheets', value: String(m.kaizensCount) },
      ],
      launchLabel: 'Open Kaizen tracker',
    },
    {
      id: 'ppsr',
      name: 'PPSR root cause solver',
      categoryLabel: '8D problem solving',
      stripe: m.activePpsrCount > 0 ? 'brand' : undefined,
      statusLabel: 'Active',
      statusTone: 'info',
      icon: Compass,
      description:
        'Practical Problem Solving Reports with 5-Whys analysis, Ishikawa fishbone diagrams, containment protocols, and standard worksheets.',
      metrics: [
        { label: 'Active 8D reports', value: String(m.activePpsrCount) },
        { label: 'Methodology', value: '5-Whys and 8D' },
        { label: 'Workflow', value: 'Committee review' },
      ],
      launchLabel: 'Open PPSR 8D',
    },
    {
      id: 'fives',
      name: '5S workplace audits',
      categoryLabel: 'Workplace discipline and standards',
      stripe: m.avgFiveSScore >= 80 ? 'ok' : m.fiveSAuditsCount > 0 ? 'warn' : undefined,
      statusLabel: 'Active',
      statusTone: m.avgFiveSScore >= 80 ? 'ok' : 'warn',
      icon: ClipboardCheck,
      description:
        'Digital workplace audits across Sort, Set In Order, Shine, Standardize, and Sustain with live photo evidence, planned schedules, and CAPA TAT.',
      metrics: [
        { label: 'Average 5S score', value: `${m.avgFiveSScore}%` },
        { label: 'Recorded audits', value: String(m.fiveSAuditsCount) },
        { label: 'Methodology', value: 'Planned & Spot' },
      ],
      launchLabel: 'Open 5S audits',
    },
    {
      id: 'redflag',
      name: 'Red flag quality system',
      categoryLabel: 'Line stop and defect escalation',
      stripe: m.openRedFlagsCount > 0 ? 'danger' : 'ok',
      statusLabel: m.openRedFlagsCount > 0 ? `${m.openRedFlagsCount} open` : 'Clear',
      statusTone: m.openRedFlagsCount > 0 ? 'danger' : 'ok',
      icon: Flag,
      description:
        'Immediate shopfloor escalation for line stoppages, critical quality defects, containment verification, and permanent closure.',
      metrics: [
        { label: 'Open alerts', value: String(m.openRedFlagsCount) },
        { label: 'Resolved alerts', value: String(m.closedRedFlagsCount) },
        { label: 'Total logged', value: String(m.redFlagsCount) },
      ],
      launchLabel: 'Open Red Flags',
    },
    {
      id: 'safety',
      name: 'Safety and near-miss tracker',
      categoryLabel: 'EHS and zero harm',
      stripe: m.openSafetyCount > 0 ? 'warn' : 'ok',
      statusLabel: m.openSafetyCount > 0 ? `${m.openSafetyCount} open` : 'Safe',
      statusTone: m.openSafetyCount > 0 ? 'warn' : 'ok',
      icon: ShieldAlert,
      description:
        'Hazard reporting for unsafe acts and unsafe conditions, near-miss registers, accident investigations, and CAPA closure.',
      metrics: [
        { label: 'Open hazards', value: String(m.openSafetyCount) },
        { label: 'Safe streak', value: '142 days' },
        { label: 'Scope', value: 'Near-miss and CAPA' },
      ],
      launchLabel: 'Open Safety desk',
    },
  ];
}
