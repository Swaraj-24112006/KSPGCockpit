import React from 'react';
import { PsqComponentSearchData } from '../../../../types';
import { ArrowLeft, ArrowRight, Flame, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Field, Input } from '../../../../ui';
import { cx } from '../../../../lib/cx';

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
    <Card className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-line pb-3 gap-2">
        <h4 className="text-sm font-semibold text-ink">
          Stage 2: Child part swapping matrix &amp; Red X isolation
        </h4>
      </div>

      {isEditable && (
        <div className="flex items-center gap-2 bg-sunken/40 p-3 rounded-lg border border-line">
          <div className="flex-1">
            <Input
              type="text"
              value={newPartName}
              onChange={(e) => setNewPartName(e.target.value)}
              placeholder="Add child part (e.g. Plunger assembly, check valve)..."
            />
          </div>
          <Button size="sm" variant="primary" icon={Plus} onClick={handleAddChildPart}>
            Add part
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {swapData.stage2.childParts.length === 0 ? (
          <Card className="bg-sunken/30 border-dashed">
            <EmptyState
              title="No child parts added"
              body='Click "Add part" above or select a preset to begin component swap analysis.'
            />
          </Card>
        ) : (
          swapData.stage2.childParts.map((part, pIdx) => {
            const isRedX = part.isDefective || part.status === 'target';
            const isElim = part.status === 'eliminated';

            return (
              <Card
                key={part.id || pIdx}
                stripe={isRedX ? 'warn' : isElim ? 'brand' : undefined}
                className={cx(
                  'space-y-3',
                  isRedX ? 'bg-warn-tint/30 border-warn' : isElim ? 'bg-brand-tint/30 border-brand/30' : ''
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">#{pIdx + 1}</Badge>
                    <h5 className="text-sm font-semibold text-ink">{part.partName}</h5>
                  </div>

                  <div className="flex items-center gap-2">
                    {isRedX ? (
                      <Badge tone="warn">
                        <Flame className="w-3 h-3" /> Red X root cause
                      </Badge>
                    ) : isElim ? (
                      <Badge tone="info">Eliminated</Badge>
                    ) : (
                      <Badge tone="neutral">Testing</Badge>
                    )}

                    {isEditable && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Trash2}
                        aria-label="Delete part"
                        onClick={() => handleRemoveChildPart(pIdx)}
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <Field label="Swap: WOW part placed in BOB unit">
                    <Input
                      type="text"
                      disabled={!isEditable}
                      value={part.wowInBobValue || ''}
                      onChange={(e) => {
                        const childParts = [...swapData.stage2.childParts];
                        childParts[pIdx].wowInBobValue = e.target.value;
                        handleUpdateSwapData({ ...swapData, stage2: { ...swapData.stage2, childParts } });
                      }}
                      placeholder="e.g. 141 bar (defect transferred)"
                    />
                  </Field>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!isEditable}
                      onClick={() => handleTogglePartDefect(pIdx, true)}
                      className={cx(
                        'flex-1 h-[var(--control-h)] px-3 rounded-md border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed',
                        isRedX
                          ? 'bg-warn text-white border-warn'
                          : 'bg-surface text-ink border-line hover:border-warn'
                      )}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>Defect transferred · Red X</span>
                    </button>

                    <button
                      type="button"
                      disabled={!isEditable}
                      onClick={() => handleTogglePartDefect(pIdx, false)}
                      className={cx(
                        'h-[var(--control-h)] px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed',
                        isElim && !isRedX
                          ? 'bg-brand text-white border-brand'
                          : 'bg-surface text-ink border-line hover:border-brand'
                      )}
                    >
                      Eliminate
                    </button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <div className="flex justify-between pt-2">
        <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={() => setActiveStageStep(1)}>
          Back to stage 1
        </Button>

        <Button size="sm" variant="primary" onClick={() => setViewMode('tree_diagram')}>
          <span>View tree canvas</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>
  );
}
