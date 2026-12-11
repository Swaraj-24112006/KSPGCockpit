import React, { useState } from 'react';
import { PsqTreeData, PsqComponentSearchData, PsqChildPartSwapItem, StandardWorksheetRow } from '../../types';
import { StandardWorksheetEditor } from './StandardWorksheetEditor';
import { PsqGraphicTree } from './PsqGraphicTree';
import {
  BLANK_PSQ_SWAP_DATA,
  DEFAULT_PSQ_SWAP_DATA,
  BLANK_PSQ_TREE_DATA,
  DEFAULT_PSQ_TREE_DATA,
  generateEliminationTreeFromWorksheet,
  PRESET_EXAMPLES,
  normalizePsqSwapData
} from './components/tree/psqEliminationData';
import { PsqStage0Card, PsqStage1Card } from './components/tree/PsqStage0Stage1Cards';
import { PsqStage2Card } from './components/tree/PsqStage2Card';
import {
  GitFork,
  CheckCircle2,
  Target,
  Sparkles,
  Table,
  Activity,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react';

export {
  BLANK_PSQ_SWAP_DATA,
  DEFAULT_PSQ_SWAP_DATA,
  BLANK_PSQ_TREE_DATA,
  DEFAULT_PSQ_TREE_DATA,
  generateEliminationTreeFromWorksheet,
  PRESET_EXAMPLES,
  normalizePsqSwapData
};

interface PsqEliminationTreeProps {
  data?: PsqTreeData;
  onChange?: (data: PsqTreeData) => void;
  standardWorksheet?: StandardWorksheetRow[];
  onStandardWorksheetChange?: (worksheet: StandardWorksheetRow[]) => void;
  isEditable?: boolean;
  compact?: boolean;
  contextInfo?: {
    title?: string;
    description?: string;
    line?: string;
    station?: string;
    partName?: string;
    partNo?: string;
    rejectionRate?: string;
    scrapCost?: string;
  };
}

export const PsqEliminationTree: React.FC<PsqEliminationTreeProps> = ({
  data = BLANK_PSQ_TREE_DATA,
  onChange,
  standardWorksheet = [],
  onStandardWorksheetChange,
  isEditable = false,
  compact = false,
  contextInfo
}) => {
  const swapData: PsqComponentSearchData = normalizePsqSwapData(data.swapData || (data as any).swap_data);
  const [viewMode, setViewMode] = useState<'studio' | 'tree_diagram' | 'split' | 'standard_worksheet'>('studio');
  const [activeStageStep, setActiveStageStep] = useState<number>(swapData.activeStage || 0);
  const [autoGenToast, setAutoGenToast] = useState(false);
  const [newPartName, setNewPartName] = useState('');

  const handleUpdateSwapData = (newSwapData: PsqComponentSearchData) => {
    if (!onChange) return;
    const defectivePart = newSwapData.stage2.childParts.find(p => p.isDefective || p.status === 'target');
    const bigX = defectivePart ? `${defectivePart.partName} (Component Search Red X)` : (data.bigXTarget || '');
    onChange({
      ...data,
      bigXTarget: bigX,
      treeType: 'swap_analysis',
      swapData: newSwapData
    });
  };

  const handleAutoGenerateFromWorksheet = (rowsToUse?: StandardWorksheetRow[]) => {
    const rows = rowsToUse || standardWorksheet;
    const generatedTree = generateEliminationTreeFromWorksheet(rows, {
      title: contextInfo?.title,
      problemStatement: contextInfo?.description,
      productComponent: contextInfo?.partName
    });
    if (onChange) {
      onChange(generatedTree);
    }
    setAutoGenToast(true);
    setTimeout(() => setAutoGenToast(false), 3000);
  };

  const handleStage0Toggle = (isGood: boolean) => {
    if (!isEditable) return;
    const updated: PsqComponentSearchData = {
      ...swapData,
      activeStage: (isGood ? Math.max(swapData.activeStage, 1) : 0) as 0 | 1 | 2,
      stage0: {
        ...swapData.stage0,
        measurementGood: isGood,
        deltaMStatus: isGood ? ('eliminated' as const) : ('target' as const),
        deltaPStatus: isGood ? ('active' as const) : ('eliminated' as const),
        notes: isGood ? "Measurement gauge is repeatable. Î”M is eliminated." : "Measurement gauge is unstable. Î”M isolated as root cause."
      }
    };
    handleUpdateSwapData(updated);
  };

  const handleStage1Toggle = (isGood: boolean) => {
    if (!isEditable) return;
    const updated: PsqComponentSearchData = {
      ...swapData,
      activeStage: (isGood ? Math.max(swapData.activeStage, 2) : 1) as 0 | 1 | 2,
      stage1: {
        ...swapData.stage1,
        processGood: isGood,
        assemblyProcessStatus: isGood ? ('eliminated' as const) : ('target' as const),
        partsStatus: isGood ? ('active' as const) : ('eliminated' as const),
        notes: isGood ? "Disassembly and re-assembly is repeatable. Assembly process is eliminated." : "Assembly torque / method defect found."
      }
    };
    handleUpdateSwapData(updated);
  };

  const handleTogglePartDefect = (index: number, isDefective: boolean) => {
    if (!isEditable) return;
    const childParts: PsqChildPartSwapItem[] = swapData.stage2.childParts.map((p, i) => {
      if (i === index) {
        return {
          ...p,
          isDefective,
          status: isDefective ? ('target' as const) : ('eliminated' as const),
          wowInBobResult: isDefective ? ('WOW' as const) : ('BOB' as const),
          bobInWowResult: isDefective ? ('BOB' as const) : ('WOW' as const),
          notes: isDefective ? `RED X ROOT CAUSE: Swapping ${p.partName} transferred the defect to BOB unit!` : 'Defect did not transfer. Eliminated.'
        };
      }
      return p;
    });

    const target = childParts.find(p => p.isDefective);
    const updated: PsqComponentSearchData = {
      ...swapData,
      stage2: {
        ...swapData.stage2,
        childParts,
        contributingPartName: target ? target.partName : '',
        notes: target ? `Red X verified on ${target.partName}.` : ''
      }
    };
    handleUpdateSwapData(updated);
  };

  const handleAddChildPart = () => {
    if (!isEditable || !newPartName.trim()) return;
    const newPart: PsqChildPartSwapItem = {
      id: `part-${Date.now()}`,
      partName: newPartName.trim(),
      wowInBobValue: '',
      wowInBobResult: '',
      bobInWowValue: '',
      bobInWowResult: '',
      isDefective: false,
      status: 'pending'
    };
    handleUpdateSwapData({
      ...swapData,
      stage2: { ...swapData.stage2, childParts: [...swapData.stage2.childParts, newPart] }
    });
    setNewPartName('');
  };

  const handleRemoveChildPart = (index: number) => {
    if (!isEditable) return;
    handleUpdateSwapData({
      ...swapData,
      stage2: { ...swapData.stage2, childParts: swapData.stage2.childParts.filter((_, i) => i !== index) }
    });
  };

  const handleTreeNodeClick = (nodeType: 'deltaM' | 'deltaP' | 'assembly' | 'parts' | 'childPart', index?: number) => {
    if (!isEditable) return;
    if (nodeType === 'deltaM') {
      handleStage0Toggle(!(swapData.stage0.deltaMStatus === 'eliminated'));
    } else if (nodeType === 'assembly') {
      handleStage1Toggle(!(swapData.stage1.assemblyProcessStatus === 'eliminated'));
    } else if (nodeType === 'childPart' && index !== undefined) {
      const part = swapData.stage2.childParts[index];
      const isDef = part ? (part.isDefective || part.status === 'target') : false;
      handleTogglePartDefect(index, !isDef);
    }
  };

  const isGaugeGood = swapData.stage0.deltaMStatus === 'eliminated';
  const isProcessGood = swapData.stage1.assemblyProcessStatus === 'eliminated';
  const targetPart = swapData.stage2.childParts?.find(p => p.isDefective || p.status === 'target');

  return (
    <div className="space-y-5 font-sans select-none text-slate-900" id="psq-swap-analysis-root">
      {autoGenToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-emerald-300 border-2 border-emerald-500/50 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-mono font-bold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Auto-generated PSQ Elimination Tree from Standard Worksheet!</span>
        </div>
      )}

      {/* TOP CONTROL BAR & VIEW MODES */}
      <div className="bg-slate-950 text-white rounded-2xl p-2.5 sm:p-3 shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30 shrink-0">
            <GitFork className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-tight text-white truncate">
              PSQ Swap &amp; Elimination Studio
            </h3>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-black uppercase font-mono px-1.5 py-0.5 rounded">
              Shainin
            </span>
            {targetPart ? (
              <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-black font-mono px-1.5 py-0.5 rounded flex items-center gap-1 animate-pulse">
                <Target className="w-2.5 h-2.5" /> Red X: {targetPart.partName}
              </span>
            ) : isGaugeGood && isProcessGood ? (
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold font-mono px-1.5 py-0.5 rounded">
                Î”M &amp; Î”P OK
              </span>
            ) : (
              <span className="bg-slate-800 text-slate-400 text-xs font-mono px-1.5 py-0.5 rounded">
                Testing
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('studio')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-1 cursor-pointer ${viewMode === 'studio'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
                }`}
              title="Step-by-step card bench"
            >
              <Activity className="w-3 h-3" />
              <span>Studio</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('tree_diagram')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-1 cursor-pointer ${viewMode === 'tree_diagram'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
                }`}
              title="Interactive Graphic Tree"
            >
              <GitFork className="w-3 h-3" />
              <span>Tree</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition hidden sm:flex items-center space-x-1 cursor-pointer ${viewMode === 'split'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
                }`}
              title="Side-by-side cards and diagram"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Split</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('standard_worksheet')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition flex items-center space-x-1 cursor-pointer ${viewMode === 'standard_worksheet'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
                }`}
              title="Standard Worksheet Table"
            >
              <Table className="w-3 h-3" />
              <span>Worksheet</span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-1 bg-slate-900/80 px-1.5 py-1 rounded-xl border border-slate-800 text-xs font-mono">
            <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
            {PRESET_EXAMPLES.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleUpdateSwapData(preset.data)}
                className="hover:bg-slate-800 text-slate-300 hover:text-white px-1.5 py-0.5 rounded transition cursor-pointer"
                title={preset.desc}
              >
                {preset.name.split(' ')[0]}
              </button>
            ))}
          </div>

          {standardWorksheet.length > 0 && (
            <button
              type="button"
              onClick={() => handleAutoGenerateFromWorksheet()}
              className="bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700 px-2 py-1 rounded-xl text-xs font-bold font-mono flex items-center space-x-1 transition cursor-pointer"
              title="Sync from Standard Worksheet"
            >
              <RefreshCw className="w-2.5 h-2.5 text-emerald-400" />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* METHODOLOGY VERDICT RIBBON */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs font-mono text-xs text-slate-700">
        <div className="flex items-center space-x-2 flex-wrap">
          <span className="font-bold text-slate-400 uppercase text-xs flex items-center gap-1">
            <Target className="w-3 h-3 text-slate-500" /> Shainin Flow:
          </span>
          <span className={isGaugeGood ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
            {isGaugeGood ? 'âœ… Î”M Eliminated' : 'â³ Î”M Gauge'}
          </span>
          <span className="text-slate-300">&rarr;</span>
          <span className={isProcessGood ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
            {isProcessGood ? 'âœ… Î”P Eliminated' : 'â³ Î”P Assembly'}
          </span>
          <span className="text-slate-300">&rarr;</span>
          {targetPart ? (
            <span className="text-rose-700 font-black bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
              ðŸŽ¯ Red X: {targetPart.partName}
            </span>
          ) : (
            <span className="text-slate-500">Child Parts Testing</span>
          )}
        </div>

        {targetPart && (
          <span className="text-xs text-emerald-800 font-bold bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded">
            Stage 2 Complete
          </span>
        )}
      </div>

      {(viewMode === 'studio' || viewMode === 'split') && (
        <div className={`grid grid-cols-1 ${viewMode === 'split' ? 'lg:grid-cols-2' : ''} gap-5`}>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { step: 0, title: "Stage 0: Gauge (Î”M)", sub: isGaugeGood ? "âœ… Repeatable" : "Test Repeatability" },
                { step: 1, title: "Stage 1: Assembly (Î”P)", sub: isProcessGood ? "âœ… Process OK" : "Test Disassembly" },
                { step: 2, title: "Stage 2: Child Parts", sub: targetPart ? `ðŸŽ¯ ${targetPart.partName}` : "Component Swaps" }
              ].map((s) => {
                const isActive = activeStageStep === s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStageStep(s.step)}
                    className={`p-3 rounded-2xl text-left border-2 transition cursor-pointer font-mono ${isActive
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                  >
                    <span className={`block text-xs font-black ${isActive ? 'text-emerald-400' : 'text-slate-900'}`}>
                      {s.title}
                    </span>
                    <span className={`block text-xs mt-0.5 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                      {s.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeStageStep === 0 && (
              <PsqStage0Card
                swapData={swapData}
                isEditable={isEditable}
                isGaugeGood={isGaugeGood}
                handleUpdateSwapData={handleUpdateSwapData}
                handleStage0Toggle={handleStage0Toggle}
                setActiveStageStep={setActiveStageStep}
              />
            )}

            {activeStageStep === 1 && (
              <PsqStage1Card
                swapData={swapData}
                isEditable={isEditable}
                isProcessGood={isProcessGood}
                handleUpdateSwapData={handleUpdateSwapData}
                handleStage1Toggle={handleStage1Toggle}
                setActiveStageStep={setActiveStageStep}
              />
            )}

            {activeStageStep === 2 && (
              <PsqStage2Card
                swapData={swapData}
                isEditable={isEditable}
                newPartName={newPartName}
                setNewPartName={setNewPartName}
                handleAddChildPart={handleAddChildPart}
                handleRemoveChildPart={handleRemoveChildPart}
                handleTogglePartDefect={handleTogglePartDefect}
                handleUpdateSwapData={handleUpdateSwapData}
                setActiveStageStep={setActiveStageStep}
                setViewMode={setViewMode}
              />
            )}
          </div>

          {viewMode === 'split' && (
            <div className="sticky top-4">
              <PsqGraphicTree
                swapData={swapData}
                isEditable={isEditable}
                onToggleNode={handleTreeNodeClick}
              />
            </div>
          )}
        </div>
      )}

      {viewMode === 'tree_diagram' && (
        <div className="space-y-4 animate-fade-in">
          <PsqGraphicTree
            swapData={swapData}
            isEditable={isEditable}
            onOpenStage={(stage) => {
              setActiveStageStep(stage);
              setViewMode('studio');
            }}
            onToggleNode={handleTreeNodeClick}
          />
        </div>
      )}

      {viewMode === 'standard_worksheet' && (
        <div className="space-y-4 animate-fade-in">
          <StandardWorksheetEditor
            rows={standardWorksheet}
            onChange={(newRows) => {
              if (onStandardWorksheetChange) {
                onStandardWorksheetChange(newRows);
              }
              handleAutoGenerateFromWorksheet(newRows);
            }}
            isEditable={isEditable}
          />
        </div>
      )}
    </div>
  );
};
