import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { Badge, Card } from '../../ui';
import { cx } from '../../lib/cx';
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
    <Card className="w-full space-y-4" id="ishikawa-fishbone-panel">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-line pb-3 gap-3">
        <div>
          <Badge tone="info">Interactive fishbone diagram</Badge>
          <h3 className="text-sm font-semibold text-ink mt-1">
            Ishikawa 6M cause-and-effect diagram
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          {normalizedRootCauses.length > 0 && (
            <Badge tone="danger">
              P# Highlighted problem points ({normalizedRootCauses.length})
            </Badge>
          )}
          <span>Click any bone category to inspect logged causes</span>
        </div>
      </div>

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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2 bg-sunken/40 flex items-start gap-3">
          <div className="p-2 bg-brand-tint text-brand-ink rounded-md shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-ink">
              Category lens: {activeObj ? activeObj.title : 'All categories'}
            </h4>
            <p className="text-xs text-ink-muted leading-normal">
              {activeObj
                ? activeObj.desc
                : 'Select or hover over any primary bone above to see industrial guidelines and inspect underlying causes.'}
            </p>
          </div>
        </Card>

        <Card className="bg-sunken/40 flex flex-col justify-between">
          <span className="text-xs font-semibold text-ink-muted block mb-1.5">Legend indicators</span>
          <div className="grid grid-cols-2 gap-1.5 text-xs text-ink font-medium">
            <span>Man (people)</span>
            <span>Machine (hardware)</span>
            <span>Material (stock)</span>
            <span>Methods (SOP)</span>
            <span>Milieu (environment)</span>
            <span>Measurement</span>
            <div className="col-span-2 pt-1.5 mt-0.5 border-t border-line">
              <Badge tone="danger">P# Highlighted root cause</Badge>
            </div>
          </div>
        </Card>
      </div>

      <div className="border-t border-line pt-4">
        <h4 className="text-xs font-semibold text-ink-muted mb-2.5">
          Detailed cause matrix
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
                className={cx(
                  'text-left p-2.5 rounded-lg border transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-brand-tint border-brand'
                    : catProblemCount > 0
                    ? 'bg-danger-tint/40 border-danger/40 hover:bg-danger-tint/60'
                    : 'bg-surface border-line hover:bg-sunken/50'
                )}
                style={{ borderLeftWidth: '3px', borderLeftColor: catProblemCount > 0 ? 'var(--color-danger)' : cat.color }}
              >
                <div className="flex items-center justify-between mb-1.5 gap-1">
                  <span className="text-xs font-semibold text-ink truncate">
                    {cat.shortTitle}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {catProblemCount > 0 && (
                      <Badge tone="danger">P{catProblemCount}</Badge>
                    )}
                    <span className="text-xs text-ink-muted tabular-nums">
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
                          className={cx(
                            'text-xs leading-tight p-1 rounded-sm border flex items-start gap-1',
                            rcMeta
                              ? 'bg-danger-tint border-danger/40 text-danger-ink font-semibold whitespace-normal break-words'
                              : 'bg-sunken/50 border-line text-ink-muted truncate'
                          )}
                        >
                          {rcMeta ? (
                            <span className="px-1 rounded-sm bg-danger text-white text-xs font-semibold shrink-0">
                              {rcMeta.tag}
                            </span>
                          ) : (
                            <span>·</span>
                          )}
                          <span>{cause}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-xs text-ink-muted">No causes logged</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
