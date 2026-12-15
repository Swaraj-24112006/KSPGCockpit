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
import { Badge, Button, Card } from '../../ui';
import { cx } from '../../lib/cx';
import {
  GitFork,
  CheckCircle2,
  Target,
  Table as TableIcon,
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
        notes: isGood ? 'Measurement gauge is repeatable. ΔM is eliminated.' : 'Measurement gauge is unstable. ΔM isolated as root cause.'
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
        notes: isGood ? 'Disassembly and re-assembly is repeatable. Assembly process is eliminated.' : 'Assembly torque / method defect found.'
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
          notes: isDefective ? `Red X root cause: Swapping ${p.partName} transferred the defect to BOB unit.` : 'Defect did not transfer. Eliminated.'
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
    <div className="space-y-4 select-none text-ink" id="psq-swap-analysis-root">
      {autoGenToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-surface text-ink border border-line border-l-4 border-l-ok px-4 py-3 rounded-lg shadow-overlay flex items-center gap-2 text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-ok shrink-0" />
          <span>Generated PSQ elimination tree from standard worksheet.</span>
        </div>
      )}

      <Card className="p-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 bg-brand-tint text-brand-ink rounded-md shrink-0">
            <GitFork className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h3 className="text-sm font-semibold text-ink truncate">
              PSQ swap &amp; elimination studio
            </h3>
            <Badge tone="neutral">Shainin</Badge>
            {targetPart ? (
              <Badge tone="danger">Red X: {targetPart.partName}</Badge>
            ) : isGaugeGood && isProcessGood ? (
              <Badge tone="ok">&Delta;M &amp; &Delta;P OK</Badge>
            ) : (
              <Badge tone="neutral">Testing</Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 bg-sunken p-1 rounded-md border border-line">
            <Button
              size="sm"
              variant={viewMode === 'studio' ? 'primary' : 'ghost'}
              icon={Activity}
              onClick={() => setViewMode('studio')}
            >
              Studio
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'tree_diagram' ? 'primary' : 'ghost'}
              icon={GitFork}
              onClick={() => setViewMode('tree_diagram')}
            >
              Tree
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'split' ? 'primary' : 'ghost'}
              icon={SlidersHorizontal}
              className="hidden sm:inline-flex"
              onClick={() => setViewMode('split')}
            >
              Split
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'standard_worksheet' ? 'primary' : 'ghost'}
              icon={TableIcon}
              onClick={() => setViewMode('standard_worksheet')}
            >
              Worksheet
            </Button>
          </div>

          <div className="hidden lg:flex items-center gap-1 bg-sunken px-1.5 py-1 rounded-md border border-line">
            {PRESET_EXAMPLES.map((preset) => (
              <Button
                key={preset.name}
                size="sm"
                variant="ghost"
                onClick={() => handleUpdateSwapData(preset.data)}
                title={preset.desc}
              >
                {preset.name.split(' ')[0]}
              </Button>
            ))}
          </div>

          {standardWorksheet.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              onClick={() => handleAutoGenerateFromWorksheet()}
              title="Sync from standard worksheet"
            >
              Sync
            </Button>
          )}
        </div>
      </Card>

      <div className="bg-sunken/50 border border-line rounded-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-ink-muted inline-flex items-center gap-1">
            <Target className="w-3.5 h-3.5" /> Shainin flow:
          </span>
          <span className={isGaugeGood ? 'text-ok-ink font-semibold' : 'text-ink-muted'}>
            {isGaugeGood ? 'ΔM eliminated' : 'ΔM gauge'}
          </span>
          <span className="text-ink-muted">&rarr;</span>
          <span className={isProcessGood ? 'text-ok-ink font-semibold' : 'text-ink-muted'}>
            {isProcessGood ? 'ΔP eliminated' : 'ΔP assembly'}
          </span>
          <span className="text-ink-muted">&rarr;</span>
          {targetPart ? (
            <Badge tone="danger">Red X: {targetPart.partName}</Badge>
          ) : (
            <span className="text-ink-muted">Child parts testing</span>
          )}
        </div>

        {targetPart && <Badge tone="ok">Stage 2 complete</Badge>}
      </div>

      {(viewMode === 'studio' || viewMode === 'split') && (
        <div className={cx('grid grid-cols-1 gap-5', viewMode === 'split' && 'lg:grid-cols-2')}>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[
                { step: 0, title: 'Stage 0: Gauge (ΔM)', sub: isGaugeGood ? 'Repeatable' : 'Test repeatability' },
                { step: 1, title: 'Stage 1: Assembly (ΔP)', sub: isProcessGood ? 'Process OK' : 'Test disassembly' },
                { step: 2, title: 'Stage 2: Child parts', sub: targetPart ? targetPart.partName : 'Component swaps' }
              ].map((s) => {
                const isActive = activeStageStep === s.step;
                return (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStageStep(s.step)}
                    className={cx(
                      'p-3 rounded-lg text-left border transition-colors cursor-pointer',
                      isActive
                        ? 'bg-brand-tint text-brand-ink border-brand'
                        : 'bg-surface text-ink border-line hover:bg-sunken/40'
                    )}
                  >
                    <span className="block text-xs font-semibold">{s.title}</span>
                    <span className="block text-xs text-ink-muted mt-0.5 truncate">{s.sub}</span>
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
        <PsqGraphicTree
          swapData={swapData}
          isEditable={isEditable}
          onOpenStage={(stage) => {
            setActiveStageStep(stage);
            setViewMode('studio');
          }}
          onToggleNode={handleTreeNodeClick}
        />
      )}

      {viewMode === 'standard_worksheet' && (
        <StandardWorksheetEditor
          worksheet={standardWorksheet}
          onChange={(newRows) => {
            if (onStandardWorksheetChange) {
              onStandardWorksheetChange(newRows);
            }
            handleAutoGenerateFromWorksheet(newRows);
          }}
          isEditable={isEditable}
        />
      )}
    </div>
  );
};
