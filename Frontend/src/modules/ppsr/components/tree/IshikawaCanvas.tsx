import React from 'react';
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
    <div className="relative w-full overflow-x-auto bg-slate-50/50 rounded-2xl border border-slate-200 p-4">
      <svg
        viewBox="0 0 800 400"
        className="w-full min-w-[720px] h-auto transition-all"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="backboneGradient" gradientUnits="userSpaceOnUse" x1="25" y1="200" x2="655" y2="200">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="50%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>

          <marker id="spineArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
          </marker>

          <filter id="glowFilter" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="softShadow" filterUnits="userSpaceOnUse" x="-50" y="-50" width="900" height="500">
            <feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.1" />
          </filter>
        </defs>

        {/* Fish Tail (Left hand side) */}
        <g transform="translate(0,0)">
          <path
            d="M 50,200 L 12,130 L 25,200 L 12,270 Z"
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M 32,170 L 18,155 M 36,190 L 20,185 M 36,210 L 20,215 M 32,230 L 18,245"
            stroke="#94a3b8"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        <line
          x1="25"
          y1="200"
          x2="655"
          y2="200"
          stroke="#475569"
          strokeWidth="5"
          strokeLinecap="round"
        />

        <line
          x1="25"
          y1="200"
          x2="655"
          y2="200"
          stroke="url(#backboneGradient)"
          strokeWidth="5"
          strokeLinecap="round"
          markerEnd="url(#spineArrow)"
        />

        <line
          x1="655"
          y1="200"
          x2="685"
          y2="200"
          stroke="#dc2626"
          strokeWidth="2.5"
          strokeDasharray="4 2"
        />

        <g stroke="#94a3b8" strokeWidth="2" opacity="0.8">
          <circle cx="210" cy="200" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
          <circle cx="380" cy="200" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
          <circle cx="550" cy="200" r="3.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
        </g>

        {/* CATEGORY RIB BONES */}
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
              className="cursor-pointer transition-all duration-300"
              onMouseEnter={() => setHoveredCategory(cat.key)}
              onMouseLeave={() => setHoveredCategory(null)}
              onClick={() => setSelectedCategory(selectedCategory === cat.key ? null : cat.key)}
            >
              {hasProblem && (
                <line
                  x1={cat.xStart}
                  y1={cat.yStart}
                  x2={cat.xSpine}
                  y2={200}
                  stroke="#dc2626"
                  strokeWidth={isHighlighted ? '10' : '6'}
                  strokeLinecap="round"
                  opacity="0.18"
                />
              )}

              {isHighlighted && (
                <line
                  x1={cat.xStart}
                  y1={cat.yStart}
                  x2={cat.xSpine}
                  y2={200}
                  stroke={cat.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.25"
                  filter="url(#glowFilter)"
                />
              )}

              <line
                x1={cat.xStart}
                y1={cat.yStart}
                x2={cat.xSpine}
                y2={200}
                stroke={isHighlighted ? cat.color : hasProblem ? '#ef4444' : '#94a3b8'}
                strokeWidth={isHighlighted ? '3' : hasProblem ? '2.2' : '1.5'}
                strokeLinecap="round"
                className="transition-all duration-300"
              />

              <g filter="url(#softShadow)">
                <rect
                  x={cat.xStart - 65}
                  y={cat.isTop ? cat.yStart - 30 : cat.yStart + 5}
                  width="130"
                  height="25"
                  rx="6"
                  fill={isHighlighted ? cat.color : hasProblem ? '#fff1f2' : '#ffffff'}
                  stroke={hasProblem && !isHighlighted ? '#dc2626' : hasCauses ? cat.color : '#cbd5e1'}
                  strokeWidth={hasProblem ? '2' : '1.5'}
                  className="transition-colors duration-300"
                />

                <text
                  x={cat.xStart + 8}
                  y={cat.isTop ? cat.yStart - 13 : cat.yStart + 21}
                  textAnchor="middle"
                  fill={isHighlighted ? '#ffffff' : hasProblem ? '#991b1b' : hasCauses ? '#1e293b' : '#64748b'}
                  fontSize="8.5"
                  fontWeight="900"
                  fontFamily="monospace"
                  className="select-none"
                >
                  {cat.shortTitle}
                </text>

                <g transform={`translate(${cat.xStart - 52}, ${cat.isTop ? cat.yStart - 25 : cat.yStart + 10}) scale(0.6)`}>
                  <circle cx="12" cy="12" r="15" fill={isHighlighted ? '#ffffff' : hasProblem ? '#ffe4e6' : '#f1f5f9'} />
                  <foreignObject x="4" y="4" width="16" height="16">
                    <CatIcon className="w-4 h-4" style={{ color: isHighlighted ? cat.color : hasProblem ? '#dc2626' : '#64748b' }} />
                  </foreignObject>
                </g>

                {hasCauses && (
                  <g transform={`translate(${cat.xStart + 45}, ${cat.isTop ? cat.yStart - 24 : cat.yStart + 11})`}>
                    <circle cx="6" cy="6" r="6" fill={isHighlighted ? '#ffffff' : hasProblem ? '#dc2626' : cat.color} />
                    <text x="6" y="9.5" textAnchor="middle" fill={isHighlighted ? cat.color : '#ffffff'} fontSize="7" fontWeight="bold">
                      {cat.list.length}
                    </text>
                  </g>
                )}

                {hasProblem && (
                  <g transform={`translate(${cat.xStart + 58}, ${cat.isTop ? cat.yStart - 34 : cat.yStart + 1})`}>
                    <rect x="-7" y="-1" width="18" height="11" rx="3" fill="#dc2626" stroke="#ffffff" strokeWidth="1" />
                    <text x="2" y="7" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="900">
                      ★{problemCount}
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
                    {isCauseProblem && (
                      <line
                        x1={Xt}
                        y1={Yt}
                        x2={Xb}
                        y2={Yt}
                        stroke="#fca5a5"
                        strokeWidth="6"
                        strokeLinecap="round"
                        opacity="0.65"
                      />
                    )}

                    <line
                      x1={Xt}
                      y1={Yt}
                      x2={Xb}
                      y2={Yt}
                      stroke={isCauseProblem ? '#dc2626' : isHighlighted ? cat.color : '#cbd5e1'}
                      strokeWidth={isCauseProblem ? '2.5' : isHighlighted ? '1.5' : '1.1'}
                      strokeDasharray={isCauseProblem ? undefined : '2 1'}
                      className="transition-all duration-300"
                    />

                    {isCauseProblem ? (
                      <g>
                        <circle
                          cx={Xt}
                          cy={Yt}
                          r="7.5"
                          fill="rgba(220, 38, 38, 0.16)"
                          stroke="#dc2626"
                          strokeWidth="1"
                          className="animate-pulse"
                        />
                        <polygon
                          points={`${Xt},${Yt - 5} ${Xt + 5},${Yt} ${Xt},${Yt + 5} ${Xt - 5},${Yt}`}
                          fill="#dc2626"
                          stroke="#fef08a"
                          strokeWidth="1.3"
                        />
                      </g>
                    ) : (
                      <circle
                        cx={Xt}
                        cy={Yt}
                        r={isHighlighted ? '3.5' : '2.2'}
                        fill={isHighlighted ? '#ffffff' : '#94a3b8'}
                        stroke={cat.color}
                        strokeWidth="1"
                      />
                    )}

                    {isCauseProblem && rcMeta ? (
                      <foreignObject
                        x={Xb - 46}
                        y={Yt - 19}
                        width="128"
                        height="38"
                      >
                        <div
                          xmlns="http://www.w3.org/1999/xhtml"
                          title={`Highlighted Problem (${rcMeta.tag}): ${cause}`}
                          className="h-full flex items-center justify-end pr-1 select-none"
                        >
                          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-rose-50 to-amber-50 border border-red-600 shadow-sm max-w-full">
                            <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[6.5px] font-black font-mono tracking-tight shrink-0 leading-tight">
                              ★ {rcMeta.tag}
                            </span>
                            <span className="text-[7.5px] leading-[9px] font-black text-red-950 line-clamp-2 text-left">
                              {cause}
                            </span>
                          </div>
                        </div>
                      </foreignObject>
                    ) : (
                      <foreignObject
                        x={Xb - 6}
                        y={Yt - 15}
                        width="85"
                        height="30"
                      >
                        <div
                          xmlns="http://www.w3.org/1999/xhtml"
                          title={cause}
                          className={`text-[8px] leading-[9.5px] text-right pr-2 select-none overflow-hidden text-ellipsis line-clamp-3 transition-colors duration-200 ${
                            isHighlighted ? 'text-indigo-950 font-black' : 'text-slate-600 font-semibold group-hover/cause:text-slate-900'
                          }`}
                        >
                          {cause}
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}

              {cat.list.length === 0 && (
                <g opacity="0.35">
                  <line
                    x1={cat.xStart + 35}
                    y1={cat.isTop ? cat.yStart + 40 : cat.yStart - 40}
                    x2={cat.xStart + 75}
                    y2={cat.isTop ? cat.yStart + 40 : cat.yStart - 40}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                  <text
                    x={cat.xStart + 55}
                    y={cat.isTop ? cat.yStart + 35 : cat.yStart - 45}
                    fill="#94a3b8"
                    fontSize="6.5"
                    fontStyle="italic"
                    textAnchor="middle"
                  >
                    No variables
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* FISH HEAD */}
        <g filter="url(#softShadow)">
          <path
            d="M 640,105 C 700,105 780,145 780,200 C 780,255 700,295 640,295 Z"
            fill="#eef2ff"
            stroke="#4f46e5"
            strokeWidth="2"
          />
          <path
            d="M 655,145 C 668,168 668,232 655,255"
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="735" cy="165" r="7" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.5" />
          <circle cx="737" cy="165" r="3.5" fill="#ef4444" className="animate-pulse" />
          <circle cx="739" cy="163" r="1.2" fill="#ffffff" />

          <foreignObject x="658" y="155" width="100" height="95">
            <div xmlns="http://www.w3.org/1999/xhtml" className="h-full flex flex-col items-center justify-center text-center p-1 select-none">
              <span className="text-[7px] font-black uppercase text-indigo-600 tracking-widest block font-mono">
                NOK EFFECT
              </span>
              <span className="text-[8px] font-black text-rose-700 uppercase leading-[11px] line-clamp-4 font-mono mt-1 px-1 py-0.5 bg-rose-50 rounded border border-rose-200/80">
                {problemTitle || 'Root Failure'}
              </span>
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}
