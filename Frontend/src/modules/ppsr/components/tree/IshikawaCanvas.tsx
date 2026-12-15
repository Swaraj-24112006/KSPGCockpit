import React from 'react';
import { cx } from '../../../../lib/cx';
import { IshikawaCategoryConfig, NormalizedRootCause } from './ishikawaUtils';

interface IshikawaCanvasProps {
  categories: IshikawaCategoryConfig[];
  problemTitle: string;
  hoveredCategory: string | null;
  selectedCategory: string | null;
  setHoveredCategory: (cat: string | null) => void;
  setSelectedCategory: (cat: string | null) => void;
  getRootCauseMeta: (catKey: string, causeText: string) => NormalizedRootCause | null;
  isRootCause: (catKey: string, causeText: string) => boolean;
}

export function IshikawaCanvas({
  categories,
  problemTitle,
  hoveredCategory,
  selectedCategory,
  setHoveredCategory,
  setSelectedCategory,
  getRootCauseMeta,
  isRootCause
}: IshikawaCanvasProps) {
  return (
    <div className="relative w-full overflow-x-auto bg-sunken/30 rounded-lg border border-line p-4">
      <svg
        viewBox="0 0 800 400"
        className="w-full min-w-[720px] h-auto"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker id="spineArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-brand)" />
          </marker>
        </defs>

        <g transform="translate(0,0)">
          <path
            d="M 50,200 L 12,130 L 25,200 L 12,270 Z"
            fill="var(--color-sunken)"
            stroke="var(--color-control)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M 32,170 L 18,155 M 36,190 L 20,185 M 36,210 L 20,215 M 32,230 L 18,245"
            stroke="var(--color-ink-muted)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        <line
          x1="25"
          y1="200"
          x2="655"
          y2="200"
          stroke="var(--color-brand)"
          strokeWidth="4"
          strokeLinecap="round"
          markerEnd="url(#spineArrow)"
        />

        <line
          x1="655"
          y1="200"
          x2="685"
          y2="200"
          stroke="var(--color-danger)"
          strokeWidth="2"
          strokeDasharray="4 2"
        />

        <g stroke="var(--color-control)" strokeWidth="2">
          <circle cx="210" cy="200" r="3.5" fill="var(--color-sunken)" stroke="var(--color-ink-muted)" strokeWidth="1" />
          <circle cx="380" cy="200" r="3.5" fill="var(--color-sunken)" stroke="var(--color-ink-muted)" strokeWidth="1" />
          <circle cx="550" cy="200" r="3.5" fill="var(--color-sunken)" stroke="var(--color-ink-muted)" strokeWidth="1" />
        </g>

        {categories.map((cat) => {
          const isHovered = hoveredCategory === cat.key;
          const isSelected = selectedCategory === cat.key;
          const isHighlighted = isHovered || isSelected;
          const hasCauses = cat.list.length > 0;
          const problemCount = cat.list.filter((cause) => isRootCause(cat.key, cause)).length;
          const hasProblem = problemCount > 0;
          const CatIcon = cat.icon;

          return (
            <g
              key={cat.key}
              className="cursor-pointer transition-colors"
              onMouseEnter={() => setHoveredCategory(cat.key)}
              onMouseLeave={() => setHoveredCategory(null)}
              onClick={() => setSelectedCategory(selectedCategory === cat.key ? null : cat.key)}
            >
              <line
                x1={cat.xStart}
                y1={cat.yStart}
                x2={cat.xSpine}
                y2={200}
                stroke={isHighlighted ? cat.color : hasProblem ? 'var(--color-danger)' : 'var(--color-control)'}
                strokeWidth={isHighlighted ? '2.5' : hasProblem ? '2' : '1.5'}
                strokeLinecap="round"
              />

              <g>
                <rect
                  x={cat.xStart - 65}
                  y={cat.isTop ? cat.yStart - 30 : cat.yStart + 5}
                  width="130"
                  height="26"
                  rx="6"
                  fill={isHighlighted ? cat.color : hasProblem ? 'var(--color-danger-tint)' : 'var(--color-surface)'}
                  stroke={hasProblem && !isHighlighted ? 'var(--color-danger)' : hasCauses ? cat.color : 'var(--color-line)'}
                  strokeWidth={hasProblem ? '2' : '1.5'}
                />

                <text
                  x={cat.xStart + 6}
                  y={cat.isTop ? cat.yStart - 13 : cat.yStart + 22}
                  textAnchor="middle"
                  fill={isHighlighted ? 'var(--color-surface)' : hasProblem ? 'var(--color-danger-ink)' : 'var(--color-ink)'}
                  fontSize="10"
                  fontWeight="600"
                  className="select-none"
                >
                  {cat.shortTitle}
                </text>

                <g transform={`translate(${cat.xStart - 53}, ${cat.isTop ? cat.yStart - 25 : cat.yStart + 10}) scale(0.6)`}>
                  <circle cx="12" cy="12" r="14" fill={isHighlighted ? 'var(--color-surface)' : hasProblem ? 'var(--color-danger-tint)' : 'var(--color-sunken)'} />
                  <foreignObject x="4" y="4" width="16" height="16">
                    <CatIcon className="w-4 h-4" style={{ color: isHighlighted ? cat.color : hasProblem ? 'var(--color-danger)' : 'var(--color-ink-muted)' }} />
                  </foreignObject>
                </g>

                {hasCauses && (
                  <g transform={`translate(${cat.xStart + 45}, ${cat.isTop ? cat.yStart - 23 : cat.yStart + 12})`}>
                    <circle cx="6" cy="6" r="6.5" fill={isHighlighted ? 'var(--color-surface)' : hasProblem ? 'var(--color-danger)' : cat.color} />
                    <text x="6" y="9.5" textAnchor="middle" fill={isHighlighted ? cat.color : 'var(--color-surface)'} fontSize="8" fontWeight="600">
                      {cat.list.length}
                    </text>
                  </g>
                )}

                {hasProblem && (
                  <g transform={`translate(${cat.xStart + 58}, ${cat.isTop ? cat.yStart - 34 : cat.yStart + 1})`}>
                    <rect x="-8" y="-1" width="22" height="12" rx="3" fill="var(--color-danger)" stroke="var(--color-surface)" strokeWidth="1" />
                    <text x="3" y="8" textAnchor="middle" fill="var(--color-surface)" fontSize="8" fontWeight="600">
                      P{problemCount}
                    </text>
                  </g>
                )}
              </g>

              {cat.list.map((cause, cIdx) => {
                const count = cat.list.length;
                const fraction = count === 1 ? 0.58 : 0.24 + (cIdx * 0.60) / (count - 1);
                const Xt = cat.xStart + fraction * (cat.xSpine - cat.xStart);
                const Yt = cat.yStart + fraction * (200 - cat.yStart);
                const branchWidth = 85;
                const Xb = Xt - branchWidth;
                const rcMeta = getRootCauseMeta(cat.key, cause);
                const isCauseProblem = Boolean(rcMeta);

                return (
                  <g key={`cause-${cat.key}-${cIdx}`} className="group/cause">
                    <line
                      x1={Xt}
                      y1={Yt}
                      x2={Xb}
                      y2={Yt}
                      stroke={isCauseProblem ? 'var(--color-danger)' : isHighlighted ? cat.color : 'var(--color-control)'}
                      strokeWidth={isCauseProblem ? '2' : isHighlighted ? '1.5' : '1'}
                      strokeDasharray={isCauseProblem ? undefined : '2 1'}
                    />

                    {isCauseProblem ? (
                      <polygon
                        points={`${Xt},${Yt - 5} ${Xt + 5},${Yt} ${Xt},${Yt + 5} ${Xt - 5},${Yt}`}
                        fill="var(--color-danger)"
                        stroke="var(--color-surface)"
                        strokeWidth="1.2"
                      />
                    ) : (
                      <circle
                        cx={Xt}
                        cy={Yt}
                        r={isHighlighted ? '3.5' : '2.2'}
                        fill={isHighlighted ? 'var(--color-surface)' : 'var(--color-ink-muted)'}
                        stroke={cat.color}
                        strokeWidth="1"
                      />
                    )}

                    {isCauseProblem && rcMeta ? (
                      <foreignObject
                        x={Xb - 52}
                        y={Yt - 20}
                        width="134"
                        height="40"
                      >
                        <div
                          xmlns="http://www.w3.org/1999/xhtml"
                          title={`Highlighted cause (${rcMeta.tag}): ${cause}`}
                          className="h-full flex items-center justify-end pr-1 select-none"
                        >
                          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-danger-tint border border-danger max-w-full">
                            <span className="px-1 rounded-sm bg-danger text-white text-xs font-semibold shrink-0 leading-tight">
                              {rcMeta.tag}
                            </span>
                            <span className="text-xs leading-tight font-medium text-danger-ink truncate text-left">
                              {cause}
                            </span>
                          </div>
                        </div>
                      </foreignObject>
                    ) : (
                      <foreignObject
                        x={Xb - 12}
                        y={Yt - 16}
                        width="90"
                        height="32"
                      >
                        <div
                          xmlns="http://www.w3.org/1999/xhtml"
                          title={cause}
                          className={cx(
                            'text-xs leading-tight text-right pr-2 select-none overflow-hidden line-clamp-2',
                            isHighlighted ? 'text-ink font-semibold' : 'text-ink-muted font-medium'
                          )}
                        >
                          {cause}
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}

              {cat.list.length === 0 && (
                <g opacity="0.55">
                  <line
                    x1={cat.xStart + 35}
                    y1={cat.isTop ? cat.yStart + 40 : cat.yStart - 40}
                    x2={cat.xStart + 75}
                    y2={cat.isTop ? cat.yStart + 40 : cat.yStart - 40}
                    stroke="var(--color-control)"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <text
                    x={cat.xStart + 55}
                    y={cat.isTop ? cat.yStart + 35 : cat.yStart - 45}
                    fill="var(--color-ink-muted)"
                    fontSize="9"
                    textAnchor="middle"
                  >
                    No variables
                  </text>
                </g>
              )}
            </g>
          );
        })}

        <g>
          <path
            d="M 640,105 C 700,105 780,145 780,200 C 780,255 700,295 640,295 Z"
            fill="var(--color-brand-tint)"
            stroke="var(--color-brand)"
            strokeWidth="2"
          />
          <path
            d="M 655,145 C 668,168 668,232 655,255"
            fill="none"
            stroke="var(--color-brand)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="735" cy="165" r="7" fill="var(--color-surface)" stroke="var(--color-brand)" strokeWidth="1.5" />
          <circle cx="737" cy="165" r="3.5" fill="var(--color-danger)" />

          <foreignObject x="654" y="150" width="108" height="104">
            <div xmlns="http://www.w3.org/1999/xhtml" className="h-full flex flex-col items-center justify-center text-center p-1 select-none">
              <span className="text-xs font-semibold text-brand-ink block">
                NOK effect
              </span>
              <span className="text-xs font-medium text-danger-ink leading-tight line-clamp-3 mt-1 px-1.5 py-0.5 bg-danger-tint rounded-sm border border-danger/30">
                {problemTitle || 'Root failure'}
              </span>
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}
