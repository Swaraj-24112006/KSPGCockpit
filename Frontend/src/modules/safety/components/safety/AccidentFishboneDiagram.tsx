import React, { useState } from 'react';
import { Briefcase, Cpu, FileCheck, Globe, Shield, User } from 'lucide-react';
import { Badge, Card } from '../../../../ui';
import { EHS_CATEGORY_OPTIONS, FishboneCategoryMeta, FishboneCauseMatrix } from './FishboneCauseMatrix';

export interface IshikawaCausesData {
  ppe: string[];
  environmental: string[];
  machineEquipment: string[];
  injuredPerson: string[];
  management: string[];
  jobProcedure: string[];
}

interface AccidentFishboneDiagramProps {
  causes?: IshikawaCausesData;
  problemTitle?: string;
  interactive?: boolean;
  onToggleCause?: (category: keyof IshikawaCausesData, item: string) => void;
  compact?: boolean;
}

export default function AccidentFishboneDiagram({
  causes,
  problemTitle = 'Cut injury on left hand thumb',
  interactive = false,
  onToggleCause,
  compact = false,
}: AccidentFishboneDiagramProps) {
  const [hoveredCategory, setHoveredCategory] = useState<keyof IshikawaCausesData | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<keyof IshikawaCausesData | null>(null);

  const data: IshikawaCausesData = causes || {
    ppe: [],
    environmental: [],
    machineEquipment: [],
    injuredPerson: [],
    management: [],
    jobProcedure: [],
  };

  const categories: (FishboneCategoryMeta & {
    icon: React.ComponentType<any>;
    color: string;
    lightBg: string;
  })[] = [
    {
      key: 'ppe',
      shortTitle: 'PPE',
      strokeVar: 'var(--color-brand)',
      icon: Shield,
      color: 'var(--color-brand)',
      lightBg: 'var(--color-brand-tint)',
      list: data.ppe || [],
      allOptions: EHS_CATEGORY_OPTIONS.ppe,
      xStart: 140,
      xSpine: 225,
      yStart: 52,
      isTop: true,
    },
    {
      key: 'environmental',
      shortTitle: 'Environment',
      strokeVar: 'var(--color-ok)',
      icon: Globe,
      color: 'var(--color-ok)',
      lightBg: 'var(--color-ok-tint)',
      list: data.environmental || [],
      allOptions: EHS_CATEGORY_OPTIONS.environmental,
      xStart: 325,
      xSpine: 410,
      yStart: 52,
      isTop: true,
    },
    {
      key: 'machineEquipment',
      shortTitle: 'Machine & Material',
      strokeVar: 'var(--color-warn)',
      icon: Cpu,
      color: 'var(--color-warn)',
      lightBg: 'var(--color-warn-tint)',
      list: data.machineEquipment || [],
      allOptions: EHS_CATEGORY_OPTIONS.machineEquipment,
      xStart: 510,
      xSpine: 595,
      yStart: 52,
      isTop: true,
    },
    {
      key: 'injuredPerson',
      shortTitle: 'Injured Person',
      strokeVar: 'var(--color-brand)',
      icon: User,
      color: 'var(--color-brand)',
      lightBg: 'var(--color-brand-tint)',
      list: data.injuredPerson || [],
      allOptions: EHS_CATEGORY_OPTIONS.injuredPerson,
      xStart: 140,
      xSpine: 225,
      yStart: 368,
      isTop: false,
    },
    {
      key: 'management',
      shortTitle: 'Management',
      strokeVar: 'var(--color-danger)',
      icon: Briefcase,
      color: 'var(--color-danger)',
      lightBg: 'var(--color-danger-tint)',
      list: data.management || [],
      allOptions: EHS_CATEGORY_OPTIONS.management,
      xStart: 325,
      xSpine: 410,
      yStart: 368,
      isTop: false,
    },
    {
      key: 'jobProcedure',
      shortTitle: 'Job Procedure',
      strokeVar: 'var(--color-ink-muted)',
      icon: FileCheck,
      color: 'var(--color-brand)',
      lightBg: 'var(--color-sunken)',
      list: data.jobProcedure || [],
      allOptions: EHS_CATEGORY_OPTIONS.jobProcedure,
      xStart: 510,
      xSpine: 595,
      yStart: 368,
      isTop: false,
    },
  ];

  const totalIdentified = categories.reduce((acc, c) => acc + c.list.length, 0);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between border-b border-line pb-2 gap-2">
        <div className="flex items-center gap-2">
          <Badge tone="info">Ishikawa 6M</Badge>
          <h3 className="text-sm font-semibold text-ink">Accident cause-and-effect diagram</h3>
        </div>
        <Badge tone={totalIdentified > 0 ? 'danger' : 'neutral'}>
          {totalIdentified} active cause{totalIdentified === 1 ? '' : 's'}
        </Badge>
      </div>

      <div className="w-full overflow-x-auto bg-sunken rounded-lg border border-line p-3">
        <svg viewBox="-75 0 925 420" className="w-full min-w-[740px] h-auto" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <marker
              id="safetySpineArrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="8"
              markerHeight="8"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-danger)" />
            </marker>
          </defs>

          <g>
            <path
              d="M 52,210 L 12,138 L 26,210 L 12,282 Z"
              fill="var(--color-surface)"
              stroke="var(--color-ink-muted)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>

          <line
            x1="26"
            y1="210"
            x2="685"
            y2="210"
            stroke="var(--color-brand)"
            strokeWidth="4"
            strokeLinecap="round"
            markerEnd="url(#safetySpineArrow)"
          />

          <g transform="translate(355, 210)">
            <rect
              x="-165"
              y="-11"
              width="330"
              height="22"
              rx="6"
              fill="var(--color-ink)"
              stroke="var(--color-line)"
              strokeWidth="1"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="var(--color-surface)"
              fontSize="10"
              fontWeight="600"
            >
              Unsafe conditions and acts contributing to accident
            </text>
          </g>

          <line
            x1="685"
            y1="210"
            x2="715"
            y2="210"
            stroke="var(--color-danger)"
            strokeWidth="2.5"
            strokeDasharray="4 2"
          />

          <g>
            <circle cx="225" cy="210" r="4" fill="var(--color-surface)" stroke="var(--color-ink-muted)" strokeWidth="1.5" />
            <circle cx="410" cy="210" r="4" fill="var(--color-surface)" stroke="var(--color-ink-muted)" strokeWidth="1.5" />
            <circle cx="595" cy="210" r="4" fill="var(--color-surface)" stroke="var(--color-ink-muted)" strokeWidth="1.5" />
          </g>

          {categories.map((cat) => {
            const isHovered = hoveredCategory === cat.key;
            const isSelected = selectedCategory === cat.key;
            const isHighlighted = isHovered || isSelected;
            const hasCauses = cat.list.length > 0;
            const CatIcon = cat.icon;

            const branchesToRender =
              cat.list.length > 0
                ? cat.list.map((label) => ({ label, active: true }))
                : cat.allOptions.slice(0, 3).map((label) => ({ label, active: false }));

            return (
              <g
                key={cat.key}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredCategory(cat.key)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() => setSelectedCategory(selectedCategory === cat.key ? null : cat.key)}
              >
                <line
                  x1={cat.xStart}
                  y1={cat.yStart}
                  x2={cat.xSpine}
                  y2={210}
                  stroke={isHighlighted || hasCauses ? cat.color : 'var(--color-line)'}
                  strokeWidth={isHighlighted ? '3' : hasCauses ? '2.2' : '1.5'}
                  strokeLinecap="round"
                />

                <g>
                  <rect
                    x={cat.xStart - 72}
                    y={cat.isTop ? cat.yStart - 32 : cat.yStart + 6}
                    width="144"
                    height="26"
                    rx="6"
                    fill={isHighlighted ? cat.color : 'var(--color-surface)'}
                    stroke={hasCauses || isHighlighted ? cat.color : 'var(--color-line)'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={cat.xStart + 6}
                    y={cat.isTop ? cat.yStart - 15 : cat.yStart + 22}
                    textAnchor="middle"
                    fill={isHighlighted ? 'var(--color-surface)' : 'var(--color-ink)'}
                    fontSize="10"
                    fontWeight="600"
                  >
                    {cat.shortTitle}
                  </text>
                  <g
                    transform={`translate(${cat.xStart - 62}, ${cat.isTop ? cat.yStart - 27 : cat.yStart + 11}) scale(0.62)`}
                  >
                    <circle cx="12" cy="12" r="14" fill={isHighlighted ? 'var(--color-surface)' : cat.lightBg} />
                    <foreignObject x="4" y="4" width="16" height="16">
                      <CatIcon className="w-4 h-4" style={{ color: cat.color }} />
                    </foreignObject>
                  </g>
                  {hasCauses && (
                    <g transform={`translate(${cat.xStart + 54}, ${cat.isTop ? cat.yStart - 25 : cat.yStart + 13})`}>
                      <circle cx="6" cy="6" r="7" fill={isHighlighted ? 'var(--color-surface)' : cat.color} />
                      <text
                        x="6"
                        y="9.5"
                        textAnchor="middle"
                        fill={isHighlighted ? cat.color : 'var(--color-surface)'}
                        fontSize="10"
                        fontWeight="600"
                      >
                        {cat.list.length}
                      </text>
                    </g>
                  )}
                </g>

                {branchesToRender.map((branch, cIdx) => {
                  const count = branchesToRender.length;
                  const fraction = count === 1 ? 0.52 : 0.24 + (cIdx * 0.56) / Math.max(1, count - 1);
                  const Xt = cat.xStart + fraction * (cat.xSpine - cat.xStart);
                  const Yt = cat.yStart + fraction * (210 - cat.yStart);
                  const Xb = Xt - 105;

                  return (
                    <g
                      key={`branch-${cat.key}-${cIdx}`}
                      onClick={(e) => {
                        if (interactive && onToggleCause) {
                          e.stopPropagation();
                          onToggleCause(cat.key, branch.label);
                        }
                      }}
                      className={interactive ? 'cursor-pointer' : ''}
                    >
                      <line
                        x1={Xt}
                        y1={Yt}
                        x2={Xb}
                        y2={Yt}
                        stroke={branch.active ? cat.color : 'var(--color-line)'}
                        strokeWidth={branch.active ? '1.8' : '1'}
                        strokeDasharray={branch.active ? undefined : '2 2'}
                      />
                      <circle
                        cx={Xt}
                        cy={Yt}
                        r={branch.active ? '4' : '2.5'}
                        fill={branch.active ? cat.color : 'var(--color-surface)'}
                        stroke={branch.active ? 'var(--color-surface)' : 'var(--color-ink-muted)'}
                        strokeWidth="1.2"
                      />
                      <text
                        x={Xb - 2}
                        y={Yt + 3}
                        textAnchor="end"
                        fill={branch.active ? 'var(--color-ink)' : 'var(--color-ink-muted)'}
                        fontSize="10"
                        fontWeight={branch.active ? '600' : '400'}
                      >
                        {branch.label.length > 26 ? `${branch.label.slice(0, 24)}..` : branch.label}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          <g>
            <path
              d="M 672,110 C 735,110 828,150 828,210 C 828,270 735,310 672,310 Z"
              fill="var(--color-danger-tint)"
              stroke="var(--color-danger)"
              strokeWidth="2"
            />
            <path
              d="M 688,150 C 702,175 702,245 688,270"
              fill="none"
              stroke="var(--color-danger)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="778" cy="170" r="6" fill="var(--color-surface)" stroke="var(--color-danger)" strokeWidth="1.5" />
            <circle cx="780" cy="170" r="3" fill="var(--color-danger)" />
            <text x="748" y="198" textAnchor="middle" fill="var(--color-danger-ink)" fontSize="10" fontWeight="600">
              Accident effect
            </text>
            <text x="748" y="216" textAnchor="middle" fill="var(--color-ink)" fontSize="10" fontWeight="600">
              {problemTitle.slice(0, 18)}
            </text>
            {problemTitle.length > 18 && (
              <text x="748" y="232" textAnchor="middle" fill="var(--color-ink)" fontSize="10" fontWeight="600">
                {problemTitle.slice(18, 36)}
              </text>
            )}
          </g>
        </svg>
      </div>

      {!compact && (
        <FishboneCauseMatrix
          categories={categories}
          data={data}
          interactive={interactive}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onToggleCause={onToggleCause}
        />
      )}
    </Card>
  );
}
