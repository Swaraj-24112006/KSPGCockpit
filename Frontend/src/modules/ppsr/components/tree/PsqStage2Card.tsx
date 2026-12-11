import React from 'react';
import { PsqComponentSearchData } from '../../../../types';
import { ArrowLeft, ArrowRight, Flame, Plus, Trash2 } from 'lucide-react';

interface PsqStage2CardProps {
  swapData: PsqComponentSearchData;
  isEditable: boolean;
  newPartName: string;
  setNewPartName: (v: string) => void;
  handleAddChildPart: () => void;
  handleRemoveChildPart: (index: number) => void;
  handleTogglePartDefect: (index: number, isDefective: boolean) => void;
  handleUpdateSwapData: (data: PsqComponentSearchData) => void;
  setActiveStageStep: (step: number) => void;
  setViewMode: (mode: 'studio' | 'tree_diagram' | 'split' | 'standard_worksheet') => void;
}

export function PsqStage2Card({
  swapData,
  isEditable,
  newPartName,
  setNewPartName,
  handleAddChildPart,
  handleRemoveChildPart,
  handleTogglePartDefect,
  handleUpdateSwapData,
  setActiveStageStep,
  setViewMode,
}: PsqStage2CardProps) {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xs space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
        <div>
          <h4 className="text-sm font-black uppercase font-mono text-slate-900">
            ðŸ§© Stage 2: Child Part Swapping Matrix &amp; Red X Hunting
          </h4>
        </div>
      </div>

      {isEditable && (
        <div className="flex items-center space-x-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <input
            type="text"
            value={newPartName}
            onChange={(e) => setNewPartName(e.target.value)}
            placeholder="Add Child Part (e.g. Plunger Assembly, Check Valve)..."
            className="bg-white border-2 border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 flex-1 outline-none focus:border-indigo-600"
          />
          <button
            type="button"
            onClick={handleAddChildPart}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-mono font-bold text-xs px-4 py-2 rounded-xl transition flex items-center space-x-1 cursor-pointer shadow-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Part</span>
          </button>
        </div>
      )}

      <div className="space-y-3">
        {swapData.stage2.childParts.length === 0 ? (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-8 rounded-2xl text-center text-slate-400 font-mono text-xs">
            No child parts added to this component search matrix yet. Click &quot;Add Part&quot; above or pick a preset.
          </div>
        ) : (
          swapData.stage2.childParts.map((part, pIdx) => {
            const isRedX = part.isDefective || part.status === 'target';
            const isElim = part.status === 'eliminated';

            return (
              <div
                key={part.id || pIdx}
                className={`p-4 rounded-2xl border-2 transition font-mono space-y-3 ${isRedX
                  ? 'bg-amber-50 border-amber-500 shadow-md ring-4 ring-amber-300/40'
                  : isElim
                    ? 'bg-sky-50/60 border-sky-300'
                    : 'bg-white border-slate-200'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="bg-slate-900 text-white text-xs font-black px-2 py-0.5 rounded-md">
                      #{pIdx + 1}
                    </span>
                    <h5 className="text-sm font-black text-slate-900">{part.partName}</h5>
                  </div>

                  <div className="flex items-center space-x-2">
                    {isRedX ? (
                      <span className="bg-amber-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-xl uppercase flex items-center gap-1 shadow-2xs">
                        <Flame className="w-3 h-3" /> RED X ROOT CAUSE
                      </span>
                    ) : isElim ? (
                      <span className="bg-sky-100 text-sky-950 font-bold text-xs px-2 py-0.5 rounded-lg">
                        Eliminated ðŸš«
                      </span>
                    ) : (
                      <span className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-lg">
                        Testing...
                      </span>
                    )}

                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChildPart(pIdx)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Delete Part"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-white/80 border border-slate-200 p-2.5 rounded-xl">
                    <span className="text-xs text-slate-500 font-bold block">Swap: WOW Part placed in BOB Unit</span>
                    <input
                      type="text"
                      disabled={!isEditable}
                      value={part.wowInBobValue || ''}
                      onChange={(e) => {
                        const childParts = [...swapData.stage2.childParts];
                        childParts[pIdx].wowInBobValue = e.target.value;
                        handleUpdateSwapData({ ...swapData, stage2: { ...swapData.stage2, childParts } });
                      }}
                      placeholder="e.g. 141 bar (Defect transferred)"
                      className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-full text-xs font-bold mt-1 text-slate-900"
                    />
                  </div>

                  <div className="flex items-center space-x-2 pt-2 sm:pt-0">
                    <button
                      type="button"
                      disabled={!isEditable}
                      onClick={() => handleTogglePartDefect(pIdx, true)}
                      className={`flex-1 py-2.5 px-3 rounded-xl border-2 text-xs font-black flex items-center justify-center space-x-1.5 transition cursor-pointer ${isRedX
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-amber-400'
                        }`}
                    >
                      <Flame className="w-3.5 h-3.5 text-amber-950" />
                      <span>Defect Transferred &rarr; RED X ðŸŽ¯</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isEditable}
                      onClick={() => handleTogglePartDefect(pIdx, false)}
                      className={`py-2.5 px-3 rounded-xl border-2 text-xs font-bold transition cursor-pointer ${isElim && !isRedX
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-sky-400'
                        }`}
                    >
                      <span>Eliminate ðŸš«</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex justify-between pt-2">
        <button
          type="button"
          onClick={() => setActiveStageStep(1)}
          className="text-slate-600 hover:text-slate-900 font-mono font-bold text-xs flex items-center space-x-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Stage 1</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('tree_diagram')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-mono font-bold text-xs px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <span>View Pure White Tree Canvas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
