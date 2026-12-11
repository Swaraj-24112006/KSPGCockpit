import React, { useEffect } from 'react';
import { PsqComponentSearchData } from '../../types';
import { PsqGraphicTree } from './PsqGraphicTree';
import { X, GitFork, ArrowRight } from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../ui';

interface PsqStageBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  stageIndex: number;
  swapData: PsqComponentSearchData;
  onNavigateToStage?: (stageIndex: number) => void;
}

export const PsqStageBranchModal: React.FC<PsqStageBranchModalProps> = ({
  isOpen,
  onClose,
  stageIndex,
  swapData,
  onNavigateToStage
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const stageTitles: Record<number, { title: string; subtitle: string; rule: string; focus: 'all' | 'stage0' | 'stage1' | 'stage2' }> = {
    0: {
      title: 'Stage 0 tree branch: Measurement repeatability',
      subtitle: 'Mone(Y) → ΔM (Measurement gauge) vs ΔP (Process & product)',
      rule: 'Rule: If BOB remains BOB and WOW remains WOW across repeats without disassembly, the measurement system (ΔM) is eliminated with a diagonal slash and we proceed to Stage 1 (ΔP).',
      focus: 'stage0'
    },
    1: {
      title: 'Stage 1 tree branch: Assembly process vs product',
      subtitle: 'ΔP → Assembly process (torque / method) vs parts (product)',
      rule: 'Rule: If disassembled and re-assembled BOB stays BOB and WOW stays WOW, the assembly process is eliminated and variation is proven to lie within child parts.',
      focus: 'stage1'
    },
    2: {
      title: 'Stage 2 tree branch: Child part swaps & Red X isolation',
      subtitle: 'Parts → Individual child components (swapping analysis)',
      rule: 'Rule: Swapping the true defective part (Red X) into BOB turns the assembly into WOW. Re-inserting the good part into WOW restores it to BOB.',
      focus: 'stage2'
    },
    [-1]: {
      title: 'Full PSQ elimination hierarchy tree',
      subtitle: 'Complete 3-stage component search flow (Mone(Y) → ΔM → ΔP → Parts → Red X)',
      rule: 'Overall rule: Methodically isolate root cause by eliminating measurement, assembly process, and individual non-contributing components.',
      focus: 'all'
    }
  };

  const currentStageInfo = stageTitles[stageIndex] || stageTitles[-1];

  return (
    <div
      className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <Card
        padding="none"
        className="w-full max-w-4xl shadow-overlay overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-surface text-ink px-6 py-4 flex items-center justify-between border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center">
              <GitFork className="w-4 h-4" />
            </div>
            <div>
              <Badge tone="info">
                {stageIndex === -1 ? 'Full tree diagram' : `Stage ${stageIndex} visual branch`}
              </Badge>
              <h3 className="text-sm sm:text-base font-semibold text-ink mt-1">
                {currentStageInfo.title}
              </h3>
            </div>
          </div>
          <Button variant="ghost" size="sm" icon={X} aria-label="Close modal" onClick={onClose} />
        </div>

        <div className="p-6 overflow-y-auto space-y-4 bg-canvas">
          <Banner tone="info" title="Methodology guidance">
            {currentStageInfo.rule}
          </Banner>

          <PsqGraphicTree
            swapData={swapData}
            activeStageFocus={currentStageInfo.focus}
          />
        </div>

        <div className="bg-surface px-6 py-3.5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">{currentStageInfo.subtitle}</span>
          <div className="flex items-center gap-2">
            {stageIndex >= 0 && stageIndex < 2 && onNavigateToStage && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onNavigateToStage(stageIndex + 1);
                }}
              >
                <span>Proceed to stage {stageIndex + 1}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
