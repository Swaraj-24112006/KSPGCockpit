import React, { useState } from 'react';
import { Info } from 'lucide-react';
import {
  IshikawaFishboneProps,
  NormalizedRootCause,
  buildIshikawaCategories,
  normalizeIshikawaCategoryKey
} from './components/tree/ishikawaUtils';
import { IshikawaCanvas } from './components/tree/IshikawaCanvas';

export default function IshikawaFishbone({ ishikawa, problemTitle, rootCauses = [] }: IshikawaFishboneProps) {
  const normalizedRootCauses = React.useMemo<NormalizedRootCause[]>(() => {
    const items: NormalizedRootCause[] = [];
    const seen = new Set<string>();
    (Array.isArray(rootCauses) ? rootCauses : []).forEach((rc) => {
      if (!rc || typeof rc !== 'object') return;
      const text = String(rc.text || '').trim();
      if (!text) return;
      const category = normalizeIshikawaCategoryKey(rc.category);
      const dedupKey = `${category}::${text.toLowerCase()}`;
      if (seen.has(dedupKey)) return;
      seen.add(dedupKey);
      items.push({
        category,
        text,
        normText: text.toLowerCase(),
        tag: `P${items.length + 1}`,
      });
    });
    return items;
  }, [rootCauses]);

  const getRootCauseMeta = (catKey: string, causeText: string) => {
    const normCat = normalizeIshikawaCategoryKey(catKey);
    const normCause = String(causeText || '').trim().toLowerCase();
    const matched = normalizedRootCauses.find(
      (rc) => (!rc.category || rc.category === normCat) && rc.normText === normCause
    );
    if (matched) return matched;
    if (normalizedRootCauses.length === 0 && /\(selected root cause\)/i.test(causeText)) {
      return {
        category: normCat,
        text: causeText,
        normText: normCause,
        tag: 'P1',
      };
    }
    return null;
  };

  const isRootCause = (catKey: string, causeText: string) => Boolean(getRootCauseMeta(catKey, causeText));
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  let parsedIshikawa: any = ishikawa;
  if (typeof ishikawa === 'string') {
    try {
      parsedIshikawa = JSON.parse(ishikawa);
    } catch {
      parsedIshikawa = {};
    }
  }

  const data = parsedIshikawa || {};
  const categories = buildIshikawaCategories(data, normalizedRootCauses);
  const activeCategory = selectedCategory || hoveredCategory;
  const activeObj = categories.find(c => c.key === activeCategory);

  return (
    <div className="w-full bg-white border border-slate-200 rounded-2xl overflow-hidden p-6 shadow-xl relative" id="ishikawa-fishbone-panel">
      {/* Background Subtle Tech Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:1.5rem_1.5rem] opacity-45 pointer-events-none" />

      {/* Header Panel */}
      <div className="relative flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-4 mb-4 gap-3">
        <div>
          <span className="text-xs font-black tracking-widest text-indigo-700 uppercase font-mono bg-indigo-50 px-2 py-1 rounded-md border border-indigo-100">
            Interactive Fishbone Engine
          </span>
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight mt-1">
            Ishikawa 6M Cause-and-Effect Skeleton
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
          {normalizedRootCauses.length > 0 && (
            <span className="inline-flex items-center gap-1.5 bg-rose-50 border border-red-300 text-red-800 px-2.5 py-1 rounded-md font-black">
              <span className="px-1 py-0.2 rounded bg-red-600 text-white text-xs">★ P#</span>
              <span className="text-red-600">◆</span>
              <span>Highlighted Problem Point ({normalizedRootCauses.length})</span>
            </span>
          )}
          <span className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-600 animate-pulse" />
            <span>Click nodes to explore specific cause classifications</span>
          </span>
        </div>
      </div>

      {/* Main Fishbone SVG Canvas */}
      <IshikawaCanvas
        categories={categories}
        problemTitle={problemTitle}
        hoveredCategory={hoveredCategory}
        selectedCategory={selectedCategory}
        setHoveredCategory={setHoveredCategory}
        setSelectedCategory={setSelectedCategory}
        getRootCauseMeta={getRootCauseMeta}
        isRootCause={isRootCause}
      />

      {/* Selected/Hovered Category Sidebar / Details Card */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start space-x-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg shrink-0 border border-indigo-100">
            <Info className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono">
              Active Category Lens: {activeObj ? activeObj.title : 'All Categories'}
            </h4>
            <p className="text-xs text-slate-600 leading-normal">
              {activeObj
                ? activeObj.desc
                : 'Select or hover over any primary bone above to see industrial guidelines and zoom into underlying systemic components.'}
            </p>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
          <span className="text-xs text-slate-500 uppercase font-mono tracking-wider block">Legend Indicators</span>
          <div className="grid grid-cols-2 gap-2 text-[8.5px] mt-1 font-mono text-slate-600 font-semibold">
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span>MAN (People)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>MACHINE (HW)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>MATERIAL (Stock)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
              <span>METHODS (SOP)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>MILIEU (Env)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
              <span>MEASUREMENT</span>
            </span>
            <span className="col-span-2 flex items-center gap-1.5 pt-1 mt-0.5 border-t border-slate-200 text-red-800 font-black">
              <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[7.5px]">★ P#</span>
              <span className="text-red-600">◆</span>
              <span>Highlighted Problem / Root Cause</span>
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Cause Matrix Cards */}
      <div className="mt-4 border-t border-slate-200 pt-4">
        <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest font-mono mb-2.5">
          Detailed Cause Matrix
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {categories.map((cat) => {
            const hasCauses = cat.list.length > 0;
            const isSelected = selectedCategory === cat.key;
            const catProblemCount = cat.list.filter((cause) => isRootCause(cat.key, cause)).length;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(selectedCategory === cat.key ? null : cat.key)}
                className={`text-left p-2.5 rounded-xl border transition-all ${isSelected
                    ? 'bg-slate-100 border-slate-300 shadow-sm scale-102 ring-1 ring-slate-200'
                    : catProblemCount > 0
                    ? 'bg-rose-50/40 border-red-200 hover:bg-rose-50/70'
                    : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                style={{ borderLeftWidth: '3px', borderLeftColor: catProblemCount > 0 ? '#dc2626' : cat.color }}
              >
                <div className="flex items-center justify-between mb-1 gap-1">
                  <span className="text-xs font-black tracking-tight text-slate-800 uppercase font-mono">
                    {cat.shortTitle}
                  </span>
                  <div className="flex items-center gap-1">
                    {catProblemCount > 0 && (
                      <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[7px] font-black font-mono">
                        ★{catProblemCount}
                      </span>
                    )}
                    <span className="text-[8px] font-bold text-slate-500 font-mono">
                      ({cat.list.length})
                    </span>
                  </div>
                </div>
                {hasCauses ? (
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                    {cat.list.map((cause, idx) => {
                      const rcMeta = getRootCauseMeta(cat.key, cause);
                      return (
                        <div
                          key={idx}
                          className={`text-[8px] font-sans leading-tight p-1 rounded-md border flex items-start gap-1 ${
                            rcMeta
                              ? 'bg-gradient-to-r from-rose-50 to-amber-50 border-red-400 text-red-900 font-bold shadow-2xs whitespace-normal break-words'
                              : 'bg-slate-50 border-slate-100 text-slate-600 truncate'
                          }`}
                        >
                          {rcMeta ? (
                            <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[7px] font-black font-mono shrink-0">
                              ★{rcMeta.tag}
                            </span>
                          ) : (
                            <span>•</span>
                          )}
                          <span>{cause}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-[8px] text-slate-400 font-mono italic">No causes logged</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
