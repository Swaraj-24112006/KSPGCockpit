import React from 'react';
import { Check, Layers, Sliders } from 'lucide-react';
import { Badge, Button, Card, Input } from '../../../../ui';

interface LineSummary {
  line: string;
  count: number;
  effSum: number;
  fgCodes: string[];
  customCount: number;
  avgEfficiency: number;
}

interface LineCapacityConfigAndStripProps {
  canManage: boolean;
  defaultEffPctInput: string;
  setDefaultEffPctInput: (val: string) => void;
  hoursPerShiftInput: string;
  setHoursPerShiftInput: (val: string) => void;
  shiftsPerDayInput: string;
  setShiftsPerDayInput: (val: string) => void;
  savingConfig: boolean;
  onSaveGlobalConfig: (e: React.FormEvent) => void;
  lineSummaries: LineSummary[];
  lineFilter: string;
  setLineFilter: (line: string) => void;
  lineEfficiencyInputs: Record<string, string>;
  setLineEfficiencyInputs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  applyingLine: string | null;
  onApplyLineEfficiency: (line: string, fgCodes: string[], resetToDefault?: boolean) => void;
}

export const LineCapacityConfigAndStrip: React.FC<LineCapacityConfigAndStripProps> = ({
  canManage,
  defaultEffPctInput,
  setDefaultEffPctInput,
  hoursPerShiftInput,
  setHoursPerShiftInput,
  shiftsPerDayInput,
  setShiftsPerDayInput,
  savingConfig,
  onSaveGlobalConfig,
  lineSummaries,
  lineFilter,
  setLineFilter,
  lineEfficiencyInputs,
  setLineEfficiencyInputs,
  applyingLine,
  onApplyLineEfficiency
}) => (
  <>
    <Card className="bg-sunken/40">
      <form
        onSubmit={onSaveGlobalConfig}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2.5">
          <Sliders className="w-5 h-5 text-brand shrink-0" />
          <div>
            <div className="text-sm font-semibold text-ink">Plant shift &amp; fallback defaults</div>
            <div className="text-xs text-ink-muted">
              Used when an FG has blank efficiency (default 80%) and to convert hours into shifts/day.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-ink-muted">
            <span>Default eff %:</span>
            <Input
              type="number"
              step="0.5"
              min="1"
              max="100"
              disabled={!canManage}
              value={defaultEffPctInput}
              onChange={(e) => setDefaultEffPctInput(e.target.value)}
              className="w-20 tabular-nums text-xs"
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs text-ink-muted">
            <span>Hrs / shift:</span>
            <Input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              disabled={!canManage}
              value={hoursPerShiftInput}
              onChange={(e) => setHoursPerShiftInput(e.target.value)}
              className="w-20 tabular-nums text-xs"
            />
          </label>

          <label className="flex items-center gap-1.5 text-xs text-ink-muted">
            <span>Shifts / day:</span>
            <Input
              type="number"
              step="1"
              min="1"
              max="4"
              disabled={!canManage}
              value={shiftsPerDayInput}
              onChange={(e) => setShiftsPerDayInput(e.target.value)}
              className="w-16 tabular-nums text-xs"
            />
          </label>

          {canManage && (
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={Check}
              loading={savingConfig}
            >
              Save defaults
            </Button>
          )}
        </div>
      </form>
    </Card>

    {lineSummaries.length > 0 && (
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-brand" />
            <span>Per-line efficiency controls ({lineSummaries.length} lines)</span>
          </div>
          <span className="text-xs text-ink-muted">
            Click a line to filter or apply a uniform efficiency % across all FGs on that line
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {lineSummaries.map((ls) => {
            const isSelected = lineFilter === ls.line;
            const isApplying = applyingLine === ls.line;
            return (
              <div
                key={ls.line}
                className={`p-3 rounded-lg border transition-colors ${
                  isSelected
                    ? 'border-brand bg-brand-tint'
                    : 'border-line bg-canvas hover:bg-sunken/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setLineFilter(isSelected ? 'ALL' : ls.line)}
                    className="text-sm font-semibold text-ink hover:text-brand-ink text-left truncate cursor-pointer"
                  >
                    {ls.line}
                  </button>
                  <Badge tone={isSelected ? 'info' : 'neutral'} className="tabular-nums shrink-0">
                    {ls.count} FG{ls.count !== 1 ? 's' : ''} • Avg {ls.avgEfficiency}%
                  </Badge>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      step="0.5"
                      placeholder={`${ls.avgEfficiency}%`}
                      value={lineEfficiencyInputs[ls.line] ?? ''}
                      onChange={(e) =>
                        setLineEfficiencyInputs((prev) => ({
                          ...prev,
                          [ls.line]: e.target.value
                        }))
                      }
                      className="w-20 text-xs tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={isApplying}
                      onClick={() => onApplyLineEfficiency(ls.line, ls.fgCodes, false)}
                    >
                      {isApplying ? '...' : 'Apply'}
                    </Button>
                    {ls.customCount > 0 && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isApplying}
                        onClick={() => onApplyLineEfficiency(ls.line, ls.fgCodes, true)}
                        title="Reset all FGs on this line to plant default efficiency"
                      >
                        Default
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    )}
  </>
);
