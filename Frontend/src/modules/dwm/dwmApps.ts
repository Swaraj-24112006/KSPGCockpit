import { Award, BarChart3, ClipboardCheck, FileCheck2, Gauge, type LucideIcon } from 'lucide-react';

export type DwmFilter = 'all' | 'execution' | 'quality' | 'production';

export interface DwmAppDef {
  id: string;
  name: string;
  category: Exclude<DwmFilter, 'all'>;
  categoryLabel: string;
  active: boolean;
  icon: LucideIcon;
  description: string;
  capabilities: string[];
}

export const DWM_APPS: DwmAppDef[] = [
  {
    id: 'checklist',
    name: 'Checklist Verification',
    category: 'execution',
    categoryLabel: 'Shop floor execution',
    active: true,
    icon: ClipboardCheck,
    description:
      'Operator machine and pokayoke verification checklists with photo evidence, GPS geofencing, deviation management, and shift compliance logs.',
    capabilities: ['Machine checks', 'Pokayoke verify', 'Deviation logs', 'Photo evidence'],
  },
  {
    id: 'first-piece',
    name: 'First Piece Inspection Report',
    category: 'quality',
    categoryLabel: 'Quality and setup assurance',
    active: false,
    icon: FileCheck2,
    description:
      'Shift-start, tool change, and batch turnover inspection protocol validating first-off parts against engineering drawings and tolerance limits.',
    capabilities: ['Shift setup audit', 'Tolerance limits', 'Calibration sync', 'QA sign-off'],
  },
  {
    id: 'last-piece',
    name: 'Last Piece Inspection Report',
    category: 'quality',
    categoryLabel: 'Quality and tooling lifecycle',
    active: false,
    icon: Award,
    description:
      'End-of-lot inspection and tooling preservation checks identifying dimensional wear, cavity burrs, and machine drift before teardown.',
    capabilities: ['Batch closeout', 'Wear analytics', 'Die and mold check', 'Pass or fail disposition'],
  },
  {
    id: 'daily-production',
    name: 'Daily Production Report',
    category: 'production',
    categoryLabel: 'Production analytics',
    active: false,
    icon: BarChart3,
    description:
      'Shift-by-shift production volume reconciliation, plan versus actual tracking, equipment effectiveness (OEE), scrap accounting, and downtime logs.',
    capabilities: ['Plan vs actual', 'OEE metrics', 'Scrap and rework', 'Shift summary'],
  },
  {
    id: 'hourly-production',
    name: 'Hourly Production',
    category: 'production',
    categoryLabel: 'Line monitoring',
    active: false,
    icon: Gauge,
    description:
      'Hour-by-hour output tracking, takt pacing boards, bottleneck flags, and micro-stoppage detection across assembly lines.',
    capabilities: ['Hourly output', 'Takt pacing', 'Bottleneck alerts', 'Cycle speed'],
  },
];
