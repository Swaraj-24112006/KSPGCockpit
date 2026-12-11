import React from 'react';
import { PsqComponentSearchData } from '../../../../types';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';

interface PsqStage0CardProps {
  swapData: PsqComponentSearchData;
  isEditable: boolean;
  isGaugeGood: boolean;
  handleUpdateSwapData: (data: PsqComponentSearchData) => void;
  handleStage0Toggle: (isGood: boolean) => void;
  setActiveStageStep: (step: number) => void;
}

export function PsqStage0Card({
  swapData,
  isEditable,
  isGaugeGood,
  handleUpdateSwapData,
  handleStage0Toggle,
  setActiveStageStep,
}: PsqStage0CardProps) {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xs space-y-5 animate-fade-in">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h4 className="text-sm font-black uppercase font-mono text-slate-900">
            ðŸ”¬ Stage 0: Measurement Gauge Repeatability (&Delta;M)
          </h4>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs font-mono">
        <div className="bg-emerald-50 border-2 border-emerald-300 p-3 rounded-2xl">
          <span className="text-xs font-black text-emerald-900 uppercase block">BOB Baseline (Good Unit):</span>
          <input
            type="text"
            disabled={!isEditable}
            value={swapData.stage0.bobOriginal || ''}
            onChange={(e) => {
              const updated = { ...swapData, stage0: { ...swapData.stage0, bobOriginal: e.target.value } };
              handleUpdateSwapData(updated);
            }}
            placeholder="e.g. 215 bar (Good)"
            className="bg-white border border-emerald-300 rounded-xl px-3 py-1.5 w-full font-bold text-slate-900 mt-1"
          />
        </div>

        <div className="bg-rose-50 border-2 border-rose-300 p-3 rounded-2xl">
          <span className="text-xs font-black text-rose-900 uppercase block">WOW Baseline (Defective Unit):</span>
          <input
            type="text"
            disabled={!isEditable}
            value={swapData.stage0.wowOriginal || ''}
            onChange={(e) => {
              const updated = { ...swapData, stage0: { ...swapData.stage0, wowOriginal: e.target.value } };
              handleUpdateSwapData(updated);
            }}
            placeholder="e.g. 142 bar (Bad)"
            className="bg-white border border-rose-300 rounded-xl px-3 py-1.5 w-full font-bold text-slate-900 mt-1"
          />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-700 font-mono block">3 Consecutive Repeat Readings:</span>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          {[
            { label: "Repeat 1", bob: swapData.stage0.bobRepeat1, wow: swapData.stage0.wowRepeat1, bKey: 'bobRepeat1', wKey: 'wowRepeat1' },
            { label: "Repeat 2", bob: swapData.stage0.bobRepeat2, wow: swapData.stage0.wowRepeat2, bKey: 'bobRepeat2', wKey: 'wowRepeat2' },
            { label: "Repeat 3", bob: swapData.stage0.bobRepeat3, wow: swapData.stage0.wowRepeat3, bKey: 'bobRepeat3', wKey: 'wowRepeat3' }
          ].map((rep, rIdx) => (
            <div key={rIdx} className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl space-y-1.5">
              <span className="text-xs font-bold text-slate-600 block">{rep.label}</span>
              <input
                type="text"
                disabled={!isEditable}
                value={rep.bob || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage0: { ...swapData.stage0, [rep.bKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="BOB val"
                className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-full text-xs font-bold text-emerald-900"
              />
              <input
                type="text"
                disabled={!isEditable}
                value={rep.wow || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage0: { ...swapData.stage0, [rep.wKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="WOW val"
                className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-full text-xs font-bold text-rose-900"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-50 border-2 border-slate-200 p-4 rounded-2xl space-y-2">
        <span className="text-xs font-black uppercase font-mono text-slate-800 block">
          Is the Measurement System Repeatable (BOB stays BOB, WOW stays WOW)?
        </span>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage0Toggle(true)}
            className={`p-3 rounded-xl border-2 font-mono text-xs font-black flex items-center justify-center space-x-2 transition cursor-pointer ${isGaugeGood
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-4 ring-emerald-200'
              : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-500'
              }`}
          >
            <Check className="w-4 h-4" />
            <span>YES : Gauge OK (&Delta;M Eliminated)</span>
          </button>

          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage0Toggle(false)}
            className={`p-3 rounded-xl border-2 font-mono text-xs font-black flex items-center justify-center space-x-2 transition cursor-pointer ${swapData.stage0.deltaMStatus === 'target'
              ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-4 ring-rose-200'
              : 'bg-white text-slate-700 border-slate-300 hover:border-rose-500'
              }`}
          >
            <X className="w-4 h-4" />
            <span>NO : Gauge Defective (&Delta;M Root Cause)</span>
          </button>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={() => setActiveStageStep(1)}
          className="bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <span>Proceed to Stage 1 (Assembly Process)</span>
          <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      </div>
    </div>
  );
}

interface PsqStage1CardProps {
  swapData: PsqComponentSearchData;
  isEditable: boolean;
  isProcessGood: boolean;
  handleUpdateSwapData: (data: PsqComponentSearchData) => void;
  handleStage1Toggle: (isGood: boolean) => void;
  setActiveStageStep: (step: number) => void;
}

export function PsqStage1Card({
  swapData,
  isEditable,
  isProcessGood,
  handleUpdateSwapData,
  handleStage1Toggle,
  setActiveStageStep,
}: PsqStage1CardProps) {
  return (
    <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xs space-y-5 animate-fade-in">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h4 className="text-sm font-black uppercase font-mono text-slate-900">
            âš™ï¸ Stage 1: Assembly Process &amp; Torque Repeatability (&Delta;P)
          </h4>
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-700 font-mono block">3 Consecutive Re-assembly Tests:</span>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          {[
            { label: "Reassembly 1", bob: swapData.stage1.bobRepeat1, wow: swapData.stage1.wowRepeat1, bKey: 'bobRepeat1', wKey: 'wowRepeat1' },
            { label: "Reassembly 2", bob: swapData.stage1.bobRepeat2, wow: swapData.stage1.wowRepeat2, bKey: 'bobRepeat2', wKey: 'wowRepeat2' },
            { label: "Reassembly 3", bob: swapData.stage1.bobRepeat3, wow: swapData.stage1.wowRepeat3, bKey: 'bobRepeat3', wKey: 'wowRepeat3' }
          ].map((rep, rIdx) => (
            <div key={rIdx} className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl space-y-1.5">
              <span className="text-xs font-bold text-slate-600 block">{rep.label}</span>
              <input
                type="text"
                disabled={!isEditable}
                value={rep.bob || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage1: { ...swapData.stage1, [rep.bKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="BOB reassembled"
                className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-full text-xs font-bold text-emerald-900"
              />
              <input
                type="text"
                disabled={!isEditable}
                value={rep.wow || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage1: { ...swapData.stage1, [rep.wKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="WOW reassembled"
                className="bg-white border border-slate-300 rounded-lg px-2 py-1 w-full text-xs font-bold text-rose-900"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-50 border-2 border-slate-200 p-4 rounded-2xl space-y-2">
        <span className="text-xs font-black uppercase font-mono text-slate-800 block">
          Does Re-assembly Preserve the Difference (Assembly Process is OK)?
        </span>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage1Toggle(true)}
            className={`p-3 rounded-xl border-2 font-mono text-xs font-black flex items-center justify-center space-x-2 transition cursor-pointer ${isProcessGood
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-4 ring-emerald-200'
              : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-500'
              }`}
          >
            <Check className="w-4 h-4" />
            <span>YES : Assembly OK (Eliminates Process, Isolates Parts)</span>
          </button>

          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage1Toggle(false)}
            className={`p-3 rounded-xl border-2 font-mono text-xs font-black flex items-center justify-center space-x-2 transition cursor-pointer ${swapData.stage1.assemblyProcessStatus === 'target'
              ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-4 ring-rose-200'
              : 'bg-white text-slate-700 border-slate-300 hover:border-rose-500'
              }`}
          >
            <X className="w-4 h-4" />
            <span>NO : Torque/Method Defect (Process Root Cause)</span>
          </button>
        </div>
      </div>

      <div className="flex justify-between pt-2">
        <button
          type="button"
          onClick={() => setActiveStageStep(0)}
          className="text-slate-600 hover:text-slate-900 font-mono font-bold text-xs flex items-center space-x-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Stage 0</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveStageStep(2)}
          className="bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold text-xs px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
        >
          <span>Proceed to Stage 2 (Child Parts Swapping)</span>
          <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
        </button>
      </div>
    </div>
  );
}
