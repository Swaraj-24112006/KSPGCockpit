import React from 'react';
import { Eye, Star, Target, Trash2, X } from 'lucide-react';
import { PsqTreeData, StandardWorksheetRow } from '../../../../types';
import IshikawaFishbone from '../../IshikawaFishbone';
import { PsqEliminationTree } from '../../PsqEliminationTree';
import { normalizeIshikawaCat } from '../../hooks/ppsrWizardHelpers';

interface PpsrFormStep3Props {
  title: string;
  problemStatement: string;
  plant: string;
  lineStation: string;
  productComponent: string;
  amountDefects: string;
  causeLocalizationApproach: 'fishbone' | 'psq' | 'both';
  setCauseLocalizationApproach: (v: 'fishbone' | 'psq' | 'both') => void;
  psqTreeData: PsqTreeData;
  setPsqTreeData: (v: PsqTreeData) => void;
  standardWorksheet: StandardWorksheetRow[];
  setStandardWorksheet: (v: StandardWorksheetRow[]) => void;
  showFishbonePreview: boolean;
  setShowFishbonePreview: React.Dispatch<React.SetStateAction<boolean>>;
  ishikawaPoints: Record<string, string[]>;
  ishikawaRootCauses: Array<{ category: string; text: string }>;
  highlightCategory: string;
  setHighlightCategory: (v: string) => void;
  highlightProblemInput: string;
  setHighlightProblemInput: (v: string) => void;
  handleAddIshikawaPoint: (cat: string) => void;
  handleUpdateIshikawaPoint: (cat: string, idx: number, val: string) => void;
  handleRemoveIshikawaPoint: (cat: string, idx: number) => void;
  handleToggleRootCause: (cat: string, text: string) => void;
  handleAddAndHighlightProblem: () => void;
  rootCauses: Array<{ heading: string; whys: string[] }>;
  handleAddRootCause: () => void;
  handleRemoveRootCause: (idx: number) => void;
  handleUpdateRootCauseHeading: (idx: number, heading: string) => void;
  handleUpdateRootCauseWhy: (rcIdx: number, whyIdx: number, value: string) => void;
}

const ISHIKAWA_CATEGORY_META = [
  { key: 'man', label: 'ðŸ‘· MAN (People)', placeholder: 'e.g. Operator fatigue', labelCls: 'text-indigo-600', btnCls: 'text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border-indigo-200', focusCls: 'focus:border-indigo-400' },
  { key: 'machine', label: 'âš™ï¸ MACHINE (Hardware)', placeholder: 'e.g. Ruptured pre-filter', labelCls: 'text-emerald-600', btnCls: 'text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200', focusCls: 'focus:border-emerald-400' },
  { key: 'material', label: 'ðŸ“¦ MATERIAL (Stock)', placeholder: 'e.g. High static doors', labelCls: 'text-amber-600', btnCls: 'text-amber-600 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-200', focusCls: 'focus:border-amber-400' },
  { key: 'methods', label: 'ðŸ“‹ METHODS (SOPs)', placeholder: 'e.g. PMC schedule skipped', labelCls: 'text-violet-600', btnCls: 'text-violet-600 hover:text-violet-800 bg-violet-50 hover:bg-violet-100 border-violet-200', focusCls: 'focus:border-violet-400' },
  { key: 'milieu', label: 'ðŸŒ MILIEU (Environment)', placeholder: 'e.g. Ambient draft', labelCls: 'text-rose-600', btnCls: 'text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border-rose-200', focusCls: 'focus:border-rose-400' },
  { key: 'measurement', label: 'ðŸ“ MEASUREMENT', placeholder: 'e.g. Visual inspection only', labelCls: 'text-cyan-600', btnCls: 'text-cyan-600 hover:text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border-cyan-200', focusCls: 'focus:border-cyan-400' },
];

export function PpsrFormStep3(props: PpsrFormStep3Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-3">
          <div>
            <h4 className="text-xs font-black text-violet-700 uppercase tracking-widest font-mono flex items-center gap-2">
              <span>ðŸŽ¯ Step 3.1: Cause Localization Methodology Selection</span>
            </h4>
          </div>

          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => props.setCauseLocalizationApproach('fishbone')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${props.causeLocalizationApproach === 'fishbone'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              ðŸŸ Ishikawa (6M)
            </button>
            <button
              type="button"
              onClick={() => props.setCauseLocalizationApproach('psq')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${props.causeLocalizationApproach === 'psq'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              ðŸŒ³ PSQ Elimination Tree
            </button>
            <button
              type="button"
              onClick={() => props.setCauseLocalizationApproach('both')}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${props.causeLocalizationApproach === 'both'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              ðŸ”„ Both Approaches
            </button>
          </div>
        </div>

        {(props.causeLocalizationApproach === 'psq' || props.causeLocalizationApproach === 'both') && (
          <div className="pt-1">
            <PsqEliminationTree
              data={props.psqTreeData}
              onChange={props.setPsqTreeData}
              standardWorksheet={props.standardWorksheet}
              onStandardWorksheetChange={props.setStandardWorksheet}
              isEditable={true}
              contextInfo={{
                title: props.title,
                description: props.problemStatement,
                area: props.plant,
                line: props.lineStation,
                station: props.lineStation,
                partName: props.productComponent,
                partNo: props.productComponent,
                rejectionRate: props.amountDefects,
                scrapCost: '2500 â‚¬'
              } as any}
            />
          </div>
        )}
      </div>

      {(props.causeLocalizationApproach === 'fishbone' || props.causeLocalizationApproach === 'both') && (
        <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
            <h4 className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono flex items-center gap-1.5">
              <span>ðŸ“ Step 3.1: Ishikawa 6M Localization Categories</span>
            </h4>
            <button
              type="button"
              onClick={() => props.setShowFishbonePreview(prev => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-bold font-mono px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{props.showFishbonePreview ? 'Hide Fishbone Preview' : 'Preview Fishbone Presentation'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600 text-white text-xs font-black shrink-0">â˜… P#</span>
            <span>
              Use <strong className="text-red-700">â˜… Highlight</strong> on any point below (or add directly in the Highlight Box) to mark the <strong>key problem</strong>. Marked points display with unique <strong className="text-red-700">â˜… P# / â—†</strong> notation in Presentation Mode &amp; auto-fill Step 3.2.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {ISHIKAWA_CATEGORY_META.map(cat => {
              const points = props.ishikawaPoints[cat.key] || [];
              return (
                <div key={cat.key} className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className={`block text-xs font-black uppercase font-mono ${cat.labelCls}`}>{cat.label}</label>
                    <button
                      type="button"
                      onClick={() => props.handleAddIshikawaPoint(cat.key)}
                      className={`text-xs font-bold px-2 py-0.5 rounded-md border transition font-mono cursor-pointer ${cat.btnCls}`}
                    >
                      + Point
                    </button>
                  </div>

                  {points.length === 0 ? (
                    <div className="text-xs text-slate-400 italic font-mono py-2 text-center border border-dashed border-slate-200 rounded-lg">
                      No points added yet. Click &quot;+ Point&quot; above.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {points.map((point, pIdx) => {
                        const rcIndex = props.ishikawaRootCauses.findIndex(
                          rc => normalizeIshikawaCat(rc.category) === cat.key && rc.text.trim().toLowerCase() === point.trim().toLowerCase() && point.trim() !== ''
                        );
                        const isRootCause = rcIndex !== -1;
                        return (
                          <div key={pIdx} className={`flex items-center gap-1.5 group rounded-lg p-1.5 transition-colors ${isRootCause ? 'bg-rose-50 border border-red-300 ring-1 ring-red-200' : 'hover:bg-slate-50 border border-transparent'}`}>
                            <input
                              type="text"
                              value={point}
                              onChange={(e) => props.handleUpdateIshikawaPoint(cat.key, pIdx, e.target.value)}
                              placeholder={cat.placeholder}
                              className={`flex-1 min-w-0 bg-transparent border-0 border-b text-xs px-1 py-0.5 focus:outline-none transition ${cat.focusCls} ${isRootCause ? 'border-red-300 text-red-900 font-bold' : 'border-slate-200 text-slate-700'}`}
                            />
                            <button
                              type="button"
                              onClick={() => props.handleToggleRootCause(cat.key, point)}
                              className={`px-1.5 py-0.5 rounded text-xs font-black font-mono shrink-0 transition-all cursor-pointer border ${isRootCause
                                  ? 'bg-red-600 text-white border-red-700 shadow-2xs'
                                  : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-rose-50 hover:text-red-700 hover:border-red-300'
                                }`}
                              title={isRootCause ? 'Unmark highlighted problem' : 'Highlight this point as problem in Fishbone Presentation'}
                            >
                              {isRootCause ? `â˜… P${rcIndex + 1}` : 'â˜† Problem'}
                            </button>
                            <button
                              type="button"
                              onClick={() => props.handleRemoveIshikawaPoint(cat.key, pIdx)}
                              className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition shrink-0 cursor-pointer"
                              title="Remove point"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-red-200 rounded-xl p-4 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-100 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-red-100 text-red-700">
                  <Target className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="text-xs font-black uppercase text-red-800 font-mono block">
                    Highlight Problem Point for Presentation Fishbone
                  </span>
                  <span className="text-xs text-slate-500">
                    Add or select the specific cause causing the issue â€” reflected with <strong className="text-red-700">â˜… P# / â—†</strong> notation in Presentation Mode.
                  </span>
                </div>
              </div>
              <span className="text-xs font-mono font-black px-2 py-0.5 rounded bg-rose-50 text-red-700 border border-red-200">
                {props.ishikawaRootCauses.length} Highlighted
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={props.highlightCategory}
                onChange={(e) => props.setHighlightCategory(e.target.value)}
                aria-label="Problem 6M Category"
                className="sm:w-44 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400"
              >
                <option value="man">MAN (People)</option>
                <option value="machine">MACHINE (Hardware)</option>
                <option value="material">MATERIAL (Stock)</option>
                <option value="methods">METHODS (SOPs)</option>
                <option value="milieu">MILIEU (Environment)</option>
                <option value="measurement">MEASUREMENT</option>
              </select>
              <input
                type="text"
                value={props.highlightProblemInput}
                onChange={(e) => props.setHighlightProblemInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    props.handleAddAndHighlightProblem();
                  }
                }}
                placeholder="Enter exact problem / root cause to highlight in Fishbone diagram..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-400"
              />
              <button
                type="button"
                onClick={props.handleAddAndHighlightProblem}
                disabled={!props.highlightProblemInput.trim()}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-black font-mono transition cursor-pointer shrink-0 flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Star className="w-3.5 h-3.5" />
                <span>Add &amp; Highlight Problem</span>
              </button>
            </div>

            {Object.entries(props.ishikawaPoints).some(([, arr]) => Array.isArray(arr) && arr.some(p => typeof p === 'string' && p.trim())) && (
              <div className="space-y-1.5 pt-1">
                <span className="text-xs font-bold uppercase text-slate-400 font-mono block">
                  Quick Select from Entered 6M Points (click to toggle highlight):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(['man', 'machine', 'material', 'methods', 'milieu', 'measurement'] as const).flatMap(catKey =>
                    (props.ishikawaPoints[catKey] || [])
                      .filter(pt => pt.trim())
                      .map((pt, idx) => {
                        const rcIdx = props.ishikawaRootCauses.findIndex(
                          rc => normalizeIshikawaCat(rc.category) === catKey && rc.text.trim().toLowerCase() === pt.trim().toLowerCase()
                        );
                        const active = rcIdx !== -1;
                        return (
                          <button
                            key={`${catKey}-${idx}`}
                            type="button"
                            onClick={() => props.handleToggleRootCause(catKey, pt)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-mono transition cursor-pointer border ${active
                                ? 'bg-red-600 text-white border-red-700 font-bold shadow-2xs'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-red-700 hover:border-red-200 font-medium'
                              }`}
                          >
                            <span>{active ? `â˜… P${rcIdx + 1}` : 'â˜†'}</span>
                            <span className="uppercase opacity-75">[{catKey}]</span>
                            <span className="max-w-[200px] truncate">{pt}</span>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {props.ishikawaRootCauses.length > 0 && (
              <div className="bg-rose-50 border border-red-200 rounded-xl p-3 space-y-2">
                <span className="text-xs font-black uppercase text-red-700 font-mono">
                  ðŸŽ¯ Highlighted Problem Points Shown with Unique Notation ({props.ishikawaRootCauses.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {props.ishikawaRootCauses.map((rc, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 bg-white border border-red-300 text-red-900 text-xs font-bold font-mono px-2.5 py-1 rounded-lg shadow-2xs">
                      <span className="px-1 py-0.2 rounded bg-red-600 text-white text-[8.5px] font-black">â˜… P{idx + 1}</span>
                      <span>[{(rc.category || '').toUpperCase()}] {rc.text}</span>
                      <button
                        type="button"
                        onClick={() => props.handleToggleRootCause(rc.category, rc.text)}
                        className="text-red-400 hover:text-red-700 ml-0.5 cursor-pointer"
                        title="Remove highlight"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {props.showFishbonePreview && (
            <div className="pt-2">
              <IshikawaFishbone
                ishikawa={props.ishikawaPoints}
                problemTitle={props.title || 'PPSR Problem'}
                rootCauses={props.ishikawaRootCauses}
              />
            </div>
          )}
        </div>
      )}

      {/* Step 3.2: 5-Whys Flow */}
      <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h4 className="text-xs font-black text-violet-600 uppercase tracking-widest font-mono flex items-center gap-1.5">
            <span>â›“ï¸ Step 3.2: Root Cause Analysis (5-Whys Chain)</span>
          </h4>
          <button
            type="button"
            onClick={props.handleAddRootCause}
            className="bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs px-3 py-1.5 rounded-lg font-black uppercase font-mono transition flex items-center space-x-1 border border-violet-100"
          >
            <span>+ Add Root Cause</span>
          </button>
        </div>

        <div className="space-y-6">
          {props.rootCauses.map((rc, rcIdx) => (
            <div key={rcIdx} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4 relative group">
              {props.rootCauses.length > 1 && (
                <button
                  type="button"
                  onClick={() => props.handleRemoveRootCause(rcIdx)}
                  className="absolute right-3 top-3 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-100 border border-violet-200 text-violet-700 flex items-center justify-center font-black text-xs shrink-0">
                  {rcIdx + 1}
                </div>
                <div className="flex-1">
                  <label className="block text-[8px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Root Cause Heading
                  </label>
                  <input
                    type="text"
                    value={rc.heading}
                    onChange={(e) => props.handleUpdateRootCauseHeading(rcIdx, e.target.value)}
                    placeholder="e.g. Process / Method, Machine / Tooling, Detection System..."
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 transition"
                  />
                </div>
              </div>

              <div className="max-w-xl mx-auto space-y-3 pt-2">
                {[
                  "Why 1 (The Defect)",
                  "Why 2 (Immediate Cause)",
                  "Why 3 (Process Cause)",
                  "Why 4 (Technical Root)",
                  "Why 5 (Systemic Root)"
                ].map((label, wIdx) => (
                  <div key={wIdx} className="flex flex-col items-center">
                    <div className="w-full bg-slate-50/50 p-3 rounded-xl border border-slate-100 flex items-center gap-4">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs shrink-0">
                        W{wIdx + 1}
                      </div>
                      <div className="flex-1">
                        <label className="block text-[8px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</label>
                        <input
                          type="text"
                          value={rc.whys[wIdx] || ''}
                          onChange={(e) => props.handleUpdateRootCauseWhy(rcIdx, wIdx, e.target.value)}
                          placeholder={wIdx === 0 ? "e.g. Micro-dust particles on the side door surface" :
                            wIdx === 1 ? "e.g. Air flow blower introduced ambient airborne particles" :
                              wIdx === 2 ? "e.g. HEPA intake pre-filter media was torn" :
                                wIdx === 3 ? "e.g. Filter pressure differential check was not carried out" :
                                  "e.g. Preventative Maintenance schedule did not have the task logged"}
                          className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800 font-semibold"
                        />
                      </div>
                    </div>
                    {wIdx < 4 && (
                      <div className="my-1 text-slate-400 font-bold font-mono animate-bounce text-xs">
                        â†“ Why?
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
