import React from 'react';
import { IshikawaCausesData } from './AccidentFishboneDiagram';
import { Card } from '../../../../ui';

export const EHS_CATEGORY_OPTIONS: Record<keyof IshikawaCausesData, string[]> = {
  ppe: [
    'PPE not available',
    'PPE not specified',
    'Improper use of PPE',
    'PPE not in good condition',
    'Operator not wear handgloves',
  ],
  environmental: [
    'Floor/Aisle not in good condition',
    'Inadequate work space',
    'Noise level was high',
    'Poor Illumination',
    'Location was Dusty / Smoky',
  ],
  machineEquipment: [
    'Defective Machine / Equipment',
    'Inspection Procedure was not followed',
    'Faulty machine design',
    'Unusable Machine',
    'Sharp edge/oily/odd size material',
    'Chemical (corrosive / toxic / flammable)',
  ],
  injuredPerson: [
    'Failure to follow SOP',
    'Inadequate job experience',
    'Inadequate training',
    'Physically unsuitable',
    'Employee under stress',
    'Improper body posture',
    'Operator Negligence',
  ],
  management: [
    'Failure to detect/report unsafe act/condition',
    'Failure to correct Unsafe condition',
    'Lack of training to Supervisor',
    'Hazards/SOP not communicated to employee',
    'Lack of supervision',
  ],
  jobProcedure: [
    'SOP not prepared',
    'SOP did not cover Unsafe act or condition',
    'Wrong substitute used (make shift arrangement)',
  ],
};

export interface FishboneCategoryMeta {
  key: keyof IshikawaCausesData;
  shortTitle: string;
  strokeVar: string;
  list: string[];
  allOptions: string[];
  xStart: number;
  xSpine: number;
  yStart: number;
  isTop: boolean;
}

export function isFishboneCauseMatched(
  data: IshikawaCausesData,
  category: keyof IshikawaCausesData,
  optionLabel: string
): boolean {
  const list = data[category] || [];
  const normTarget = optionLabel.toLowerCase().replace(/[^a-z0-9]/g, '');
  return list.some((entry) => {
    const normEntry = entry.toLowerCase().replace(/[^a-z0-9]/g, '');
    return normEntry.includes(normTarget.slice(0, 16)) || normTarget.includes(normEntry.slice(0, 16));
  });
}

export function FishboneCauseMatrix({
  categories,
  data,
  interactive,
  selectedCategory,
  onSelectCategory,
  onToggleCause,
}: {
  categories: FishboneCategoryMeta[];
  data: IshikawaCausesData;
  interactive: boolean;
  selectedCategory: keyof IshikawaCausesData | null;
  onSelectCategory: (key: keyof IshikawaCausesData | null) => void;
  onToggleCause?: (category: keyof IshikawaCausesData, item: string) => void;
}) {
  return (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <h4 className="text-xs font-semibold text-ink-muted">
          {interactive
            ? 'Interactive 6-category cause matrix (click any cause to toggle)'
            : 'Detailed 6-category cause matrix'}
        </h4>
        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span>● Identified cause</span>
          <span>○ Not identified</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.key;
          return (
            <Card
              key={cat.key}
              className={`p-3 cursor-pointer ${isSelected ? 'border-brand bg-sunken' : ''}`}
              stripe={cat.list.length > 0 ? 'warn' : undefined}
              onClick={() => onSelectCategory(selectedCategory === cat.key ? null : cat.key)}
            >
              <div className="flex items-center justify-between mb-2 pb-1 border-b border-line">
                <span className="text-xs font-semibold text-ink truncate">{cat.shortTitle}</span>
                <span className="text-xs font-medium text-ink-muted tabular-nums">{cat.list.length}</span>
              </div>

              <div className="space-y-1">
                {cat.allOptions.map((option) => {
                  const active = isFishboneCauseMatched(data, cat.key, option);
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={!interactive}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (interactive && onToggleCause) onToggleCause(cat.key, option);
                      }}
                      className={`w-full text-left flex items-start gap-1.5 px-2 py-1 rounded text-xs leading-snug ${
                        active
                          ? 'bg-brand-tint text-brand-ink font-medium'
                          : interactive
                            ? 'text-ink-muted hover:bg-sunken cursor-pointer'
                            : 'text-ink-muted'
                      }`}
                    >
                      <span className="shrink-0">{active ? '●' : '○'}</span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
