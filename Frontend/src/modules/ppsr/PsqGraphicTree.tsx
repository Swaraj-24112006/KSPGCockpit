import React from 'react';
import { PsqComponentSearchData } from '../../types';
import { Target, Flame, GitFork } from 'lucide-react';
import { Badge, Button, Card } from '../../ui';
import { cx } from '../../lib/cx';

interface PsqGraphicTreeProps {
  swapData: PsqComponentSearchData;
  activeStageFocus?: 'all' | 'stage0' | 'stage1' | 'stage2';
  compact?: boolean;
  isEditable?: boolean;
  onOpenStage?: (stage: number) => void;
  onToggleNode?: (nodeType: 'deltaM' | 'deltaP' | 'assembly' | 'parts' | 'childPart', index?: number) => void;
}

export const PsqGraphicTree: React.FC<PsqGraphicTreeProps> = ({
  swapData,
  activeStageFocus = 'all',
  isEditable = false,
  onOpenStage,
  onToggleNode
}) => {
  const deltaM = swapData.stage0.deltaMStatus;
  const deltaP = swapData.stage0.deltaPStatus;
  const assembly = swapData.stage1.assemblyProcessStatus;
  const parts = swapData.stage1.partsStatus;
  const childParts = swapData.stage2.childParts || [];
  const targetPart = childParts.find(p => p.isDefective || p.status === 'target');

  return (
    <Card className="space-y-3.5 text-ink" id="psq-graphic-elimination-tree">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-line gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-brand-tint text-brand-ink flex items-center justify-center">
            <GitFork className="w-3.5 h-3.5" strokeWidth={1.75} />
          </div>
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <span>PSQ elimination tree canvas</span>
            {isEditable && <Badge tone="info">Interactive</Badge>}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge tone="info">/ Slash = Eliminated</Badge>
          <Badge tone="warn">Red X = Root cause</Badge>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 sm:p-6 flex flex-col items-center overflow-x-auto min-w-[320px] select-none">
        <div className="flex flex-col items-center">
          <div className="px-5 py-2.5 bg-brand text-white font-semibold text-sm rounded-lg border border-brand-strong flex items-center gap-2">
            <span>Mone(Y): Total defect variation</span>
          </div>
          <span className="text-xs text-ink-muted mt-1 font-medium">
            {swapData.productName || 'Final assembled unit'} ({swapData.testResultSpecification || 'Output spec'})
          </span>
          <div className="w-0.5 h-6 bg-control" />
        </div>

        <div className="w-full max-w-xl flex flex-col items-center">
          <div className="w-64 sm:w-72 h-0.5 bg-control relative">
            <div className="absolute left-0 top-0 w-0.5 h-6 bg-control" />
            <div className="absolute right-0 top-0 w-0.5 h-6 bg-control" />
          </div>

          <div className="flex items-start justify-between w-full max-w-[420px] pt-6 gap-6 sm:gap-10">
            <div className="flex flex-col items-center flex-1">
              <div
                onClick={() => isEditable && onToggleNode && onToggleNode('deltaM')}
                className={cx(
                  'relative px-4 py-3 rounded-lg text-xs font-semibold border-2 text-center w-full transition-colors',
                  isEditable && 'cursor-pointer',
                  deltaM === 'eliminated'
                    ? 'bg-brand-tint text-brand-ink border-brand/40'
                    : deltaM === 'target'
                    ? 'bg-danger-tint text-danger-ink border-danger'
                    : 'bg-surface text-ink border-line'
                )}
              >
                <span className="text-sm font-semibold">&Delta;M</span>
                <span className="block text-xs font-normal text-ink-muted mt-0.5">Measurement system</span>
                {deltaM === 'eliminated' && (
                  <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-brand stroke-2">
                    <line x1="6" y1="88%" x2="94%" y2="12%" />
                  </svg>
                )}
              </div>

              <span className={cx(
                'text-xs mt-1.5 font-medium',
                deltaM === 'eliminated' ? 'text-brand-ink' : deltaM === 'target' ? 'text-danger-ink' : 'text-ink-muted'
              )}>
                {deltaM === 'eliminated' ? 'Eliminated (repeatable)' : deltaM === 'target' ? 'Measurement defect' : 'Stage 0 testing'}
              </span>

              {onOpenStage && (
                <button
                  type="button"
                  onClick={() => onOpenStage(0)}
                  className="mt-1 text-xs text-brand-ink hover:underline cursor-pointer font-medium"
                >
                  Stage 0 card &rarr;
                </button>
              )}
            </div>

            <div className="flex flex-col items-center flex-1">
              <div
                onClick={() => isEditable && onToggleNode && onToggleNode('deltaP')}
                className={cx(
                  'px-4 py-3 rounded-lg text-xs font-semibold border-2 text-center w-full transition-colors',
                  isEditable && 'cursor-pointer',
                  deltaP === 'active'
                    ? 'bg-brand-tint text-brand-ink border-brand'
                    : 'bg-surface text-ink-muted border-line'
                )}
              >
                <span className="text-sm font-semibold">&Delta;P</span>
                <span className="block text-xs font-normal text-ink-muted mt-0.5">Process &amp; product</span>
              </div>

              <span className={cx('text-xs mt-1.5 font-medium', deltaP === 'active' ? 'text-brand-ink' : 'text-ink-muted')}>
                {deltaP === 'active' ? 'Active problem branch' : 'Pending'}
              </span>

              {(activeStageFocus === 'all' || activeStageFocus === 'stage1' || activeStageFocus === 'stage2') && (
                <div className="w-0.5 h-6 bg-control mt-2" />
              )}
            </div>
          </div>
        </div>

        {(activeStageFocus === 'all' || activeStageFocus === 'stage1' || activeStageFocus === 'stage2') && (
          <div className="w-full max-w-xl flex flex-col items-center -mt-2">
            <div className="w-72 sm:w-80 h-0.5 bg-control relative">
              <div className="absolute left-0 top-0 w-0.5 h-6 bg-control" />
              <div className="absolute right-0 top-0 w-0.5 h-6 bg-control" />
            </div>

            <div className="flex items-start justify-between w-full max-w-[460px] pt-6 gap-6 sm:gap-10">
              <div className="flex flex-col items-center flex-1">
                <div
                  onClick={() => isEditable && onToggleNode && onToggleNode('parts')}
                  className={cx(
                    'px-4 py-3 rounded-lg text-xs font-semibold border-2 text-center w-full transition-colors',
                    isEditable && 'cursor-pointer',
                    parts === 'active'
                      ? 'bg-ok-tint text-ok-ink border-ok'
                      : 'bg-surface text-ink-muted border-line'
                  )}
                >
                  <span className="text-sm font-semibold">Child parts</span>
                  <span className="block text-xs font-normal text-ink-muted mt-0.5">Component matrix</span>
                </div>

                <span className={cx('text-xs mt-1.5 font-medium', parts === 'active' ? 'text-ok-ink' : 'text-ink-muted')}>
                  {parts === 'active' ? 'Active to stage 2' : 'Pending'}
                </span>

                {(activeStageFocus === 'all' || activeStageFocus === 'stage2') && (
                  <div className="w-0.5 h-6 bg-control mt-2" />
                )}
              </div>

              <div className="flex flex-col items-center flex-1">
                <div
                  onClick={() => isEditable && onToggleNode && onToggleNode('assembly')}
                  className={cx(
                    'relative px-4 py-3 rounded-lg text-xs font-semibold border-2 text-center w-full transition-colors',
                    isEditable && 'cursor-pointer',
                    assembly === 'eliminated'
                      ? 'bg-brand-tint text-brand-ink border-brand/40'
                      : assembly === 'target'
                      ? 'bg-danger-tint text-danger-ink border-danger'
                      : 'bg-surface text-ink border-line'
                  )}
                >
                  <span className="text-sm font-semibold">Assembly process</span>
                  <span className="block text-xs font-normal text-ink-muted mt-0.5">Torque / fixture / method</span>

                  {assembly === 'eliminated' && (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-brand stroke-2">
                      <line x1="6" y1="88%" x2="94%" y2="12%" />
                    </svg>
                  )}
                </div>

                <span className={cx(
                  'text-xs mt-1.5 font-medium',
                  assembly === 'eliminated' ? 'text-brand-ink' : assembly === 'target' ? 'text-danger-ink' : 'text-ink-muted'
                )}>
                  {assembly === 'eliminated' ? 'Eliminated (method OK)' : assembly === 'target' ? 'Assembly defect' : 'Stage 1 testing'}
                </span>

                {onOpenStage && (
                  <button
                    type="button"
                    onClick={() => onOpenStage(1)}
                    className="mt-1 text-xs text-brand-ink hover:underline cursor-pointer font-medium"
                  >
                    Stage 1 card &rarr;
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {(activeStageFocus === 'all' || activeStageFocus === 'stage2') && (
          <div className="w-full flex flex-col items-center -mt-2">
            {childParts.length > 0 && (
              <div className="w-full max-w-lg h-0.5 bg-control relative">
                <div className="absolute left-0 top-0 w-0.5 h-6 bg-control" />
                <div className="absolute right-0 top-0 w-0.5 h-6 bg-control" />
                <div className="absolute left-1/2 top-0 w-0.5 h-6 bg-control -translate-x-1/2" />
              </div>
            )}

            {childParts.length === 0 ? (
              <Card className="bg-sunken/40 text-center max-w-sm mt-4 space-y-2">
                <p className="text-xs font-semibold text-ink">No child parts added yet.</p>
                <p className="text-xs text-ink-muted">Add components in Stage 2 to populate branch nodes.</p>
                {onOpenStage && (
                  <Button size="sm" variant="primary" onClick={() => onOpenStage(2)}>
                    Go to stage 2 &rarr;
                  </Button>
                )}
              </Card>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-6 w-full max-w-4xl">
                {childParts.map((part, pIdx) => {
                  const isRedX = part.isDefective || part.status === 'target';
                  const isElim = part.status === 'eliminated' || (part.wowInBobResult === 'BOB' && !isRedX);

                  return (
                    <div key={part.id || pIdx} className="flex flex-col items-center">
                      <div
                        onClick={() => isEditable && onToggleNode && onToggleNode('childPart', pIdx)}
                        className={cx(
                          'relative px-3 py-3 rounded-lg text-xs font-medium border-2 text-center w-full transition-colors',
                          isEditable && 'cursor-pointer',
                          isRedX
                            ? 'bg-warn-tint text-ink border-warn'
                            : isElim
                            ? 'bg-brand-tint text-brand-ink border-brand/40'
                            : 'bg-surface text-ink border-line'
                        )}
                      >
                        <span className="block truncate font-semibold text-xs" title={part.partName}>
                          {part.partName || `Part #${pIdx + 1}`}
                        </span>

                        <div className="mt-1.5 flex justify-center">
                          {isRedX ? (
                            <Badge tone="warn">
                              <Flame className="w-3 h-3" /> Red X
                            </Badge>
                          ) : isElim ? (
                            <Badge tone="info">Eliminated</Badge>
                          ) : (
                            <span className="text-xs text-ink-muted">Testing</span>
                          )}
                        </div>

                        {isElim && !isRedX && (
                          <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-brand stroke-2">
                            <line x1="4" y1="90%" x2="96%" y2="10%" />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {targetPart && (
        <Card stripe="warn" className="bg-warn-tint/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-md bg-warn text-white flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-medium text-warn-ink block">
                Verified root cause isolated (Red X)
              </span>
              <h4 className="text-sm font-semibold text-ink">{targetPart.partName}</h4>
              <p className="text-xs text-ink-muted mt-0.5">
                Swapping this component from WOW unit into BOB unit transferred the defect signature.
              </p>
            </div>
          </div>
          <Badge tone="warn">Red X confirmed</Badge>
        </Card>
      )}

      <div className="border-t border-line pt-3 text-xs text-ink-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>Method: Mone(Y) &rarr; &Delta;M (Measurement) &rarr; &Delta;P (Process vs parts) &rarr; Child parts swap</span>
        <span className="font-medium text-ink">Shainin PSQ standardization</span>
      </div>
    </Card>
  );
};
