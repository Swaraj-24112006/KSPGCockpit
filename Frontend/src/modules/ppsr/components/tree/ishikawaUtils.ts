import React from 'react';
import { Users, Cpu, Package, Settings, Globe, Ruler } from 'lucide-react';

export interface IshikawaData {
  man?: string[];
  machine?: string[];
  material?: string[];
  methods?: string[];
  milieu?: string[];
  measurement?: string[];
}

export interface IshikawaFishboneProps {
  ishikawa?: IshikawaData;
  problemTitle: string;
  rootCauses?: Array<{ category: string; text: string }>;
}

export interface NormalizedRootCause {
  category: string;
  text: string;
  normText: string;
  tag: string;
}

export interface IshikawaCategoryConfig {
  key: string;
  title: string;
  shortTitle: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
  lightBg: string;
  list: string[];
  xStart: number;
  xSpine: number;
  yStart: number;
  isTop: boolean;
  desc: string;
}

export function normalizeIshikawaCategoryKey(raw?: string): string {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'method' || clean === 'methods') return 'methods';
  if (clean === 'milieu' || clean === 'environment' || clean === 'mother_nature' || clean === 'mother nature') {
    return 'milieu';
  }
  if (clean === 'measurement' || clean === 'measurements' || clean === 'measure') return 'measurement';
  return clean;
}

export function cleanIshikawaList(raw: any): string[] {
  if (!raw) return [];
  if (!Array.isArray(raw)) {
    if (typeof raw === 'string') return raw.split(',').map(s => s.trim()).filter(Boolean);
    return [];
  }
  return raw.map(item => {
    if (typeof item === 'string') return item.trim();
    if (item && typeof item === 'object') return (item.text || item.name || item.cause || JSON.stringify(item)).trim();
    return String(item).trim();
  }).filter(Boolean);
}

export function buildIshikawaCategories(
  data: any,
  normalizedRootCauses: NormalizedRootCause[]
): IshikawaCategoryConfig[] {
  const mergeRootCausesForCategory = (catKey: string, list: string[]): string[] => {
    const existing = new Set(list.map((item) => item.trim().toLowerCase()));
    const extras = normalizedRootCauses
      .filter((rc) => rc.category === catKey && !existing.has(rc.normText))
      .map((rc) => rc.text);
    return extras.length > 0 ? [...list, ...extras] : list;
  };

  return [
    {
      key: 'man',
      title: 'Man (people)',
      shortTitle: 'Man',
      icon: Users,
      color: 'var(--color-brand)',
      lightBg: 'var(--color-brand-tint)',
      list: mergeRootCausesForCategory('man', cleanIshikawaList(data.man)),
      xStart: 130,
      xSpine: 210,
      yStart: 50,
      isTop: true,
      desc: 'Operator competencies, work cycles, physical limitations, fatigue, or training issues.'
    },
    {
      key: 'machine',
      title: 'Machine (hardware)',
      shortTitle: 'Machine',
      icon: Cpu,
      color: 'var(--color-ok)',
      lightBg: 'var(--color-ok-tint)',
      list: mergeRootCausesForCategory('machine', cleanIshikawaList(data.machine)),
      xStart: 300,
      xSpine: 380,
      yStart: 50,
      isTop: true,
      desc: 'Equipment faults, worn fixture pins, hydraulic pressures, tool aging, or software faults.'
    },
    {
      key: 'material',
      title: 'Material (stock)',
      shortTitle: 'Material',
      icon: Package,
      color: 'var(--color-warn)',
      lightBg: 'var(--color-warn-tint)',
      list: mergeRootCausesForCategory('material', cleanIshikawaList(data.material)),
      xStart: 470,
      xSpine: 550,
      yStart: 50,
      isTop: true,
      desc: 'Raw materials deviations, static coatings, tape residues, batch inconsistencies, or fluid specs.'
    },
    {
      key: 'methods',
      title: 'Methods (SOPs)',
      shortTitle: 'Methods',
      icon: Settings,
      color: 'var(--color-ink)',
      lightBg: 'var(--color-sunken)',
      list: mergeRootCausesForCategory('methods', cleanIshikawaList(data.methods || data.method)),
      xStart: 130,
      xSpine: 210,
      yStart: 350,
      isTop: false,
      desc: 'Standard operating procedures, check frequency, maintenance schedules, or line speed balance.'
    },
    {
      key: 'milieu',
      title: 'Milieu (environment)',
      shortTitle: 'Milieu',
      icon: Globe,
      color: 'var(--color-brand-strong)',
      lightBg: 'var(--color-brand-tint)',
      list: mergeRootCausesForCategory('milieu', cleanIshikawaList(data.milieu || data.environment || data.mother_nature)),
      xStart: 300,
      xSpine: 380,
      yStart: 350,
      isTop: false,
      desc: 'Ambient conditions, shop humidity, heat expansions, noise levels, lighting, or external drafts.'
    },
    {
      key: 'measurement',
      title: 'Measurement',
      shortTitle: 'Measure',
      icon: Ruler,
      color: 'var(--color-ink-muted)',
      lightBg: 'var(--color-sunken)',
      list: mergeRootCausesForCategory('measurement', cleanIshikawaList(data.measurement || data.measurements)),
      xStart: 470,
      xSpine: 550,
      yStart: 350,
      isTop: false,
      desc: 'Inspection resolution, manual feeler gauges vs lasers, audit frequency, or sensor calibration.'
    }
  ];
}
