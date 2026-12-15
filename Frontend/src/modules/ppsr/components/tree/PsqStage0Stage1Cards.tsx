import React from 'react';
import { PsqComponentSearchData } from '../../../../types';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { Button, Card, Field, Input } from '../../../../ui';
import { cx } from '../../../../lib/cx';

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
    <Card className="space-y-5">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <h4 className="text-sm font-semibold text-ink">
          Stage 0: Measurement gauge repeatability (&Delta;M)
        </h4>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card stripe="ok" className="bg-ok-tint/30 p-3">
          <Field label="BOB baseline (good unit)">
            <Input
              type="text"
              disabled={!isEditable}
              value={swapData.stage0.bobOriginal || ''}
              onChange={(e) => {
                const updated = { ...swapData, stage0: { ...swapData.stage0, bobOriginal: e.target.value } };
                handleUpdateSwapData(updated);
              }}
              placeholder="e.g. 215 bar (Good)"
            />
          </Field>
        </Card>

        <Card stripe="danger" className="bg-danger-tint/30 p-3">
          <Field label="WOW baseline (defective unit)">
            <Input
              type="text"
              disabled={!isEditable}
              value={swapData.stage0.wowOriginal || ''}
              onChange={(e) => {
                const updated = { ...swapData, stage0: { ...swapData.stage0, wowOriginal: e.target.value } };
                handleUpdateSwapData(updated);
              }}
              placeholder="e.g. 142 bar (Bad)"
            />
          </Field>
        </Card>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-semibold text-ink block">3 consecutive repeat readings</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { label: 'Repeat 1', bob: swapData.stage0.bobRepeat1, wow: swapData.stage0.wowRepeat1, bKey: 'bobRepeat1', wKey: 'wowRepeat1' },
            { label: 'Repeat 2', bob: swapData.stage0.bobRepeat2, wow: swapData.stage0.wowRepeat2, bKey: 'bobRepeat2', wKey: 'wowRepeat2' },
            { label: 'Repeat 3', bob: swapData.stage0.bobRepeat3, wow: swapData.stage0.wowRepeat3, bKey: 'bobRepeat3', wKey: 'wowRepeat3' }
          ].map((rep, rIdx) => (
            <Card key={rIdx} className="bg-sunken/40 p-2.5 space-y-1.5">
              <span className="text-xs font-medium text-ink-muted block">{rep.label}</span>
              <Input
                type="text"
                disabled={!isEditable}
                value={rep.bob || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage0: { ...swapData.stage0, [rep.bKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="BOB value"
              />
              <Input
                type="text"
                disabled={!isEditable}
                value={rep.wow || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage0: { ...swapData.stage0, [rep.wKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="WOW value"
              />
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-sunken/30 space-y-2.5">
        <span className="text-xs font-semibold text-ink block">
          Is the measurement system repeatable (BOB stays BOB, WOW stays WOW)?
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage0Toggle(true)}
            className={cx(
              'p-3 rounded-md border-2 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed',
              isGaugeGood
                ? 'bg-ok text-white border-ok'
                : 'bg-surface text-ink border-line hover:border-ok'
            )}
          >
            <Check className="w-4 h-4" />
            <span>Yes: Gauge OK (&Delta;M eliminated)</span>
          </button>

          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage0Toggle(false)}
            className={cx(
              'p-3 rounded-md border-2 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed',
              swapData.stage0.deltaMStatus === 'target'
                ? 'bg-danger text-white border-danger'
                : 'bg-surface text-ink border-line hover:border-danger'
            )}
          >
            <X className="w-4 h-4" />
            <span>No: Gauge defective (&Delta;M root cause)</span>
          </button>
        </div>
      </Card>

      <div className="flex justify-end pt-2">
        <Button size="sm" variant="primary" onClick={() => setActiveStageStep(1)}>
          <span>Proceed to stage 1 (assembly process)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>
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
    <Card className="space-y-5">
      <div className="flex items-center justify-between border-b border-line pb-3">
        <h4 className="text-sm font-semibold text-ink">
          Stage 1: Assembly process &amp; torque repeatability (&Delta;P)
        </h4>
      </div>

      <div className="space-y-2">
        <span className="text-xs font-semibold text-ink block">3 consecutive re-assembly tests</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { label: 'Reassembly 1', bob: swapData.stage1.bobRepeat1, wow: swapData.stage1.wowRepeat1, bKey: 'bobRepeat1', wKey: 'wowRepeat1' },
            { label: 'Reassembly 2', bob: swapData.stage1.bobRepeat2, wow: swapData.stage1.wowRepeat2, bKey: 'bobRepeat2', wKey: 'wowRepeat2' },
            { label: 'Reassembly 3', bob: swapData.stage1.bobRepeat3, wow: swapData.stage1.wowRepeat3, bKey: 'bobRepeat3', wKey: 'wowRepeat3' }
          ].map((rep, rIdx) => (
            <Card key={rIdx} className="bg-sunken/40 p-2.5 space-y-1.5">
              <span className="text-xs font-medium text-ink-muted block">{rep.label}</span>
              <Input
                type="text"
                disabled={!isEditable}
                value={rep.bob || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage1: { ...swapData.stage1, [rep.bKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="BOB reassembled"
              />
              <Input
                type="text"
                disabled={!isEditable}
                value={rep.wow || ''}
                onChange={(e) => {
                  const updated = { ...swapData, stage1: { ...swapData.stage1, [rep.wKey]: e.target.value } };
                  handleUpdateSwapData(updated);
                }}
                placeholder="WOW reassembled"
              />
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-sunken/30 space-y-2.5">
        <span className="text-xs font-semibold text-ink block">
          Does re-assembly preserve the difference (assembly process is OK)?
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage1Toggle(true)}
            className={cx(
              'p-3 rounded-md border-2 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed',
              isProcessGood
                ? 'bg-ok text-white border-ok'
                : 'bg-surface text-ink border-line hover:border-ok'
            )}
          >
            <Check className="w-4 h-4" />
            <span>Yes: Assembly OK (isolates child parts)</span>
          </button>

          <button
            type="button"
            disabled={!isEditable}
            onClick={() => handleStage1Toggle(false)}
            className={cx(
              'p-3 rounded-md border-2 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed',
              swapData.stage1.assemblyProcessStatus === 'target'
                ? 'bg-danger text-white border-danger'
                : 'bg-surface text-ink border-line hover:border-danger'
            )}
          >
            <X className="w-4 h-4" />
            <span>No: Torque / method defect (process root cause)</span>
          </button>
        </div>
      </Card>

      <div className="flex justify-between pt-2">
        <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={() => setActiveStageStep(0)}>
          Back to stage 0
        </Button>

        <Button size="sm" variant="primary" onClick={() => setActiveStageStep(2)}>
          <span>Proceed to stage 2 (child parts)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>
  );
}
