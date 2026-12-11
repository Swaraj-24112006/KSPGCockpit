import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Camera,
  Send,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../../../ui';
import { StepItem } from './operatorTypes';

interface OperatorStepCardViewProps {
  allSteps: StepItem[];
  activeStepIndex: number;
  setActiveStepIndex: React.Dispatch<React.SetStateAction<number>>;
  totalStepsCount: number;
  completedCount: number;
  failCount: number;
  currentStepItem?: StepItem;
  isSummaryStep: boolean;
  stationNumber: string;
  machineOkCount: number;
  machineTotalCount: number;
  pokayokeOkCount: number;
  pokayokeTotalCount: number;
  submitError: string | null;
  onViewReference: (url: string) => void;
  onOpenCamera: (id: string, isPokayoke: boolean, label?: string, title?: string) => void;
  onStatusChange: (step: StepItem, status: 'OK' | 'NOT_OK', autoAdvance: boolean) => void;
  onSubmitChecklist: () => void;
}

export const OperatorStepCardView: React.FC<OperatorStepCardViewProps> = ({
  allSteps,
  activeStepIndex,
  setActiveStepIndex,
  totalStepsCount,
  completedCount,
  failCount,
  currentStepItem,
  isSummaryStep,
  stationNumber,
  machineOkCount,
  machineTotalCount,
  pokayokeOkCount,
  pokayokeTotalCount,
  submitError,
  onViewReference,
  onOpenCamera,
  onStatusChange,
  onSubmitChecklist,
}) => {
  return (
    <Card padding="md" className="sm:p-6 space-y-5">
      <div className="space-y-2 border-b border-line pb-3">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Badge tone="info">
              {isSummaryStep ? 'Summary' : `Checkpoint ${activeStepIndex + 1} of ${totalStepsCount}`}
            </Badge>
            {!isSummaryStep && currentStepItem && (
              <span className="text-xs font-medium text-ink-muted">
                {currentStepItem.kind === 'machine' ? 'Machine standard' : 'Pokayoke sensor'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted tabular-nums">
              {completedCount}/{totalStepsCount} done
            </span>
            {failCount > 0 && (
              <Badge tone="danger">{failCount} NOT OK</Badge>
            )}
          </div>
        </div>

        <div className="w-full bg-sunken h-2 rounded-full overflow-hidden border border-line">
          <div
            className="bg-brand h-full transition-all duration-300"
            style={{
              width: `${isSummaryStep ? 100 : totalStepsCount > 0 ? ((activeStepIndex + 1) / totalStepsCount) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {!isSummaryStep && currentStepItem ? (
        <div className="space-y-5 py-1">
          <div>
            <h3 className="text-xl sm:text-2xl font-semibold text-ink leading-tight">
              {currentStepItem.title}
            </h3>
            <p className="text-xs text-ink-muted mt-1">
              {currentStepItem.subTitle} · Frequency: {currentStepItem.freq}
            </p>
          </div>

          <div className="bg-sunken border border-line rounded-lg p-4 space-y-1">
            <div className="text-xs font-semibold text-ink-muted">
              {currentStepItem.specLabel}
            </div>
            <div className="font-semibold text-ink text-base sm:text-lg tabular-nums">
              {currentStepItem.specValue}
            </div>
          </div>

          {currentStepItem.referencePhotoUrl && (
            <div className="bg-brand-tint border border-line rounded-lg p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentStepItem.referencePhotoUrl}
                  alt="Reference standard"
                  onClick={() => currentStepItem.referencePhotoUrl && onViewReference(currentStepItem.referencePhotoUrl)}
                  className="w-12 h-12 rounded-md object-cover border border-control shrink-0 cursor-pointer"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-brand-ink flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Visual standard SOP</span>
                  </div>
                  <p className="text-xs text-ink-muted truncate mt-0.5">
                    Coordinator standard reference condition
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Eye}
                onClick={() => currentStepItem.referencePhotoUrl && onViewReference(currentStepItem.referencePhotoUrl)}
              >
                View standard
              </Button>
            </div>
          )}

          <div className="bg-sunken border border-line rounded-lg p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {currentStepItem.photos.length > 0 ? (
                currentStepItem.photos.map((ph, idx) => (
                  <div key={ph.id} className="relative shrink-0">
                    <img
                      src={ph.dataUrl}
                      alt={`Evidence ${idx + 1}`}
                      className="w-12 h-12 object-cover rounded-md border border-ok"
                    />
                    <span className="absolute -top-1 -right-1 bg-ok text-white text-xs font-semibold w-4 h-4 rounded-full flex items-center justify-center">
                      ✓
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-ink-muted font-medium flex items-center gap-1.5 pl-1">
                  <Camera className="w-4 h-4 text-warn shrink-0" />
                  {currentStepItem.photoRequired ? 'Live camera photo required' : 'Optional photo evidence'}
                </span>
              )}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="md"
              icon={Camera}
              onClick={() =>
                onOpenCamera(
                  currentStepItem.id,
                  currentStepItem.kind === 'pokayoke',
                  currentStepItem.photoRequirementLabel,
                  currentStepItem.title
                )
              }
            >
              {currentStepItem.photos.length > 0 ? 'Add photo' : 'Snap photo'}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onStatusChange(currentStepItem, 'OK', true)}
              className={`min-h-12 py-3.5 px-4 rounded-lg font-semibold text-sm sm:text-base flex items-center justify-center gap-2 border cursor-pointer transition-colors ${
                currentStepItem.status === 'OK'
                  ? 'bg-ok text-white border-ok'
                  : 'bg-ok-tint hover:bg-surface text-ok-ink border-line'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Pass / OK</span>
            </button>

            <button
              type="button"
              onClick={() => onStatusChange(currentStepItem, 'NOT_OK', false)}
              className={`min-h-12 py-3.5 px-4 rounded-lg font-semibold text-sm sm:text-base flex items-center justify-center gap-2 border cursor-pointer transition-colors ${
                currentStepItem.status === 'NOT_OK'
                  ? 'bg-danger text-white border-danger'
                  : 'bg-danger-tint hover:bg-surface text-danger-ink border-line'
              }`}
            >
              <XCircle className="w-5 h-5" />
              <span>Not OK</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 py-4 text-center">
          <div className="w-12 h-12 bg-ok-tint text-ok-ink rounded-lg border border-line flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div>
            <h3 className="text-xl font-semibold text-ink">Checklist ready</h3>
            <p className="text-xs text-ink-muted mt-1">
              Station <span className="font-code">{stationNumber}</span> inspection verified.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="bg-sunken p-3 rounded-lg border border-line">
              <span className="text-xs font-medium text-ink-muted block">Machine checks</span>
              <span className="text-base font-semibold text-ink tabular-nums">
                {machineOkCount} / {machineTotalCount} OK
              </span>
            </div>

            <div className="bg-sunken p-3 rounded-lg border border-line">
              <span className="text-xs font-medium text-ink-muted block">Pokayoke checks</span>
              <span className="text-base font-semibold text-ink tabular-nums">
                {pokayokeOkCount} / {pokayokeTotalCount} OK
              </span>
            </div>
          </div>

          {submitError && (
            <Banner tone="danger">{submitError}</Banner>
          )}

          <Button
            type="button"
            variant="primary"
            size="md"
            icon={Send}
            onClick={onSubmitChecklist}
            className="w-full justify-center"
          >
            Submit checklist
          </Button>
        </div>
      )}

      <div className="border-t border-line pt-4 flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={activeStepIndex === 0}
          icon={ChevronLeft}
          onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
        >
          Prev
        </Button>

        <div className="flex items-center gap-1 overflow-x-auto px-1 py-1 max-w-[220px] sm:max-w-xs">
          {allSteps.map((step, idx) => {
            const isCurrent = idx === activeStepIndex;
            let pillClass = 'bg-sunken text-ink-muted border-line';
            if (step.status === 'OK') pillClass = 'bg-ok text-white border-ok';
            if (step.status === 'NOT_OK') pillClass = 'bg-danger text-white border-danger';

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={`w-8 h-8 rounded-md text-xs font-semibold shrink-0 border flex items-center justify-center cursor-pointer tabular-nums ${pillClass} ${
                  isCurrent ? 'ring-2 ring-brand' : 'opacity-85 hover:opacity-100'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setActiveStepIndex((prev) => Math.min(totalStepsCount, prev + 1))}
        >
          <span>{isSummaryStep ? 'Summary' : activeStepIndex === totalStepsCount - 1 ? 'Review' : 'Next'}</span>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
};
