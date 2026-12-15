import React from 'react';
import { Check } from 'lucide-react';
import { Card, Input } from '../../../../ui';
import { cx } from '../../../../lib/cx';

interface KaizenBenefitsMatrixProps {
  benefits: { p: boolean; q: boolean; c: boolean; d: boolean; s: boolean; m: boolean };
  toggleBenefit: (key: 'p' | 'q' | 'c' | 'd' | 's' | 'm') => void;
  costSave: number;
  setCostSave: (v: number) => void;
  benefitsReasons: Record<string, string>;
}

const BENEFIT_ITEMS = [
  { key: 'p' as const, label: 'P', name: 'Productivity' },
  { key: 'q' as const, label: 'Q', name: 'Quality' },
  { key: 'c' as const, label: 'C', name: 'Cost' },
  { key: 'd' as const, label: 'D', name: 'Delivery' },
  { key: 's' as const, label: 'S', name: 'Safety' },
  { key: 'm' as const, label: 'M', name: 'Morale' },
];

export function KaizenBenefitsMatrix({
  benefits,
  toggleBenefit,
  costSave,
  setCostSave,
  benefitsReasons,
}: KaizenBenefitsMatrixProps) {
  return (
    <Card padding="md" className="space-y-4">
      <div className="border-b border-line pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink">
            PQCDSM metric benefits matrix
          </h3>
          <span className="text-xs text-ink-muted">Select all affected areas and estimate annual savings.</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink whitespace-nowrap">Estimated cost savings:</span>
          <div className="flex items-center gap-1.5">
            <span className="text-sm text-ink-muted">₹</span>
            <div className="w-28">
              <Input
                type="number"
                value={costSave || ''}
                onChange={(e) => setCostSave(Number(e.target.value))}
                placeholder="0"
                className="font-code"
              />
            </div>
            <span className="text-xs text-ink-muted">/yr</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {BENEFIT_ITEMS.map((item) => {
          const active = benefits[item.key];
          return (
            <button
              type="button"
              key={item.key}
              onClick={() => toggleBenefit(item.key)}
              className={cx(
                'flex flex-col items-center justify-center p-3 rounded-lg border text-center transition-colors cursor-pointer',
                active
                  ? 'bg-brand-tint border-brand text-brand-ink'
                  : 'bg-surface border-line text-ink-muted hover:bg-sunken hover:text-ink'
              )}
            >
              <span className="text-lg font-semibold font-code">{item.label}</span>
              <span className="text-xs font-medium mt-0.5">{item.name}</span>
              {active && (
                <Check className="w-3.5 h-3.5 mt-1 text-brand-ink" />
              )}
            </button>
          );
        })}
      </div>

      {Object.keys(benefitsReasons).length > 0 && (
        <div className="mt-4 p-3.5 bg-sunken border border-line rounded-lg space-y-2">
          <span className="text-xs font-semibold text-ink-muted block">Metric analysis log:</span>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {Object.entries(benefitsReasons).map(([key, value]) => {
              const labelMap: Record<string, string> = {
                p: 'Productivity', q: 'Quality', c: 'Cost', d: 'Delivery', s: 'Safety', m: 'Morale'
              };
              return (
                <Card key={key} padding="md" className="flex items-start gap-2">
                  <span className="font-semibold font-code text-ink bg-sunken px-1.5 py-0.5 rounded border border-line text-xs">
                    {key.toUpperCase()}
                  </span>
                  <p className="text-ink-muted leading-snug">
                    <span className="font-semibold text-ink">{labelMap[key]}:</span> {value}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
