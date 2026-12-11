import React from 'react';
import { Check, Layers, Loader2, Sliders } from 'lucide-react';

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
    <form
      onSubmit={onSaveGlobalConfig}
      className="bg-slate-900 text-slate-100 p-4 rounded-xl border border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      <div className="flex items-center gap-2.5">
        <Sliders className="w-5 h-5 text-emerald-400 shrink-0" />
        <div>
          <div className="text-sm font-bold text-white">Plant Shift &amp; Fallback Defaults</div>
          <div className="text-xs text-slate-400">
            Used when an FG has blank efficiency (default 80%) and to convert hours into shifts/day.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-slate-300">
          <span>Default Eff %:</span>
          <input
            type="number"
            step="0.5"
            min="1"
            max="100"
            disabled={!canManage}
            value={defaultEffPctInput}
            onChange={(e) => setDefaultEffPctInput(e.target.value)}
            className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
          />
        </label>

        <label className="flex items-center gap-1.5 text-xs text-slate-300">
          <span>Hrs / Shift:</span>
          <input
            type="number"
            step="0.5"
            min="0.5"
            max="24"
            disabled={!canManage}
            value={hoursPerShiftInput}
            onChange={(e) => setHoursPerShiftInput(e.target.value)}
            className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
          />
        </label>

        <label className="flex items-center gap-1.5 text-xs text-slate-300">
          <span>Shifts / Day:</span>
          <input
            type="number"
            step="1"
            min="1"
            max="4"
            disabled={!canManage}
            value={shiftsPerDayInput}
            onChange={(e) => setShiftsPerDayInput(e.target.value)}
            className="w-16 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
          />
        </label>

        {canManage && (
          <button
            type="submit"
            disabled={savingConfig}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {savingConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            Save Defaults
          </button>
        )}
      </div>
    </form>

    {lineSummaries.length > 0 && (
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            Per-Line Efficiency Controls ({lineSummaries.length} Lines)
          </div>
          <span className="text-xs text-slate-400">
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
                className={`p-3 rounded-lg border transition-all ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-50/50 ring-1 ring-emerald-200'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setLineFilter(isSelected ? 'ALL' : ls.line)}
                    className="text-sm font-bold text-slate-900 hover:text-emerald-700 text-left truncate"
                  >
                    {ls.line}
                  </button>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 shrink-0">
                    {ls.count} FG{ls.count !== 1 ? 's' : ''} • Avg {ls.avgEfficiency}%
                  </span>
                </div>

                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <input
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
                      className="w-20 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => onApplyLineEfficiency(ls.line, ls.fgCodes, false)}
                      className="px-2 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors disabled:opacity-50"
                    >
                      {isApplying ? '...' : 'Apply'}
                    </button>
                    {ls.customCount > 0 && (
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={() => onApplyLineEfficiency(ls.line, ls.fgCodes, true)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors disabled:opacity-50"
                        title="Reset all FGs on this line to plant default efficiency"
                      >
                        Default
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    )}
  </>
);
