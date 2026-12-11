import React from 'react';
import {
  CheckCircle2,
  XCircle,
  Camera,
  Send,
  Eye,
} from 'lucide-react';
import { Badge, Banner, Button, Card } from '../../../../ui';
import { StepItem } from './operatorTypes';

interface OperatorGuidedListViewProps {
  allSteps: StepItem[];
  completedCount: number;
  totalStepsCount: number;
  submitError: string | null;
  onViewReference: (url: string) => void;
  onOpenCamera: (id: string, isPokayoke: boolean, label?: string, title?: string) => void;
  onStatusChange: (step: StepItem, status: 'OK' | 'NOT_OK', autoAdvance: boolean) => void;
  onSubmitChecklist: () => void;
}

export const OperatorGuidedListView: React.FC<OperatorGuidedListViewProps> = ({
  allSteps,
  completedCount,
  totalStepsCount,
  submitError,
  onViewReference,
  onOpenCamera,
  onStatusChange,
  onSubmitChecklist,
}) => {
  return (
    <div className="space-y-3">
      {allSteps.map((step, idx) => (
        <Card
          key={step.id}
          padding="md"
          stripe={step.status === 'OK' ? 'ok' : step.status === 'NOT_OK' ? 'danger' : undefined}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <Badge tone={step.status === 'OK' ? 'ok' : step.status === 'NOT_OK' ? 'danger' : 'neutral'}>
              <span className="tabular-nums">#{idx + 1}</span>
            </Badge>

            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-semibold text-ink">{step.title}</span>
                <span className="text-xs text-ink-muted">({step.freq})</span>
              </div>
              <p className="text-xs text-ink-muted font-medium mt-0.5 tabular-nums">
                {step.specLabel}: {step.specValue}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {step.referencePhotoUrl && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                icon={Eye}
                onClick={() => step.referencePhotoUrl && onViewReference(step.referencePhotoUrl)}
                title="View coordinator standard photo"
              >
                <span className="hidden sm:inline">SOP</span>
              </Button>
            )}

            <Button
              type="button"
              variant={step.photos.length > 0 ? 'primary' : 'secondary'}
              size="md"
              icon={Camera}
              onClick={() =>
                onOpenCamera(
                  step.id,
                  step.kind === 'pokayoke',
                  step.photoRequirementLabel,
                  step.title
                )
              }
              title="Attach live photo"
            >
              {step.photos.length > 0 ? `(${step.photos.length})` : 'Photo'}
            </Button>

            <Button
              type="button"
              variant={step.status === 'OK' ? 'primary' : 'secondary'}
              size="md"
              icon={CheckCircle2}
              onClick={() => onStatusChange(step, 'OK', false)}
            >
              OK
            </Button>

            <Button
              type="button"
              variant={step.status === 'NOT_OK' ? 'danger' : 'secondary'}
              size="md"
              icon={XCircle}
              onClick={() => onStatusChange(step, 'NOT_OK', false)}
            >
              Not OK
            </Button>
          </div>
        </Card>
      ))}

      <div className="pt-2 space-y-2">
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
          Submit verified checklist ({completedCount}/{totalStepsCount})
        </Button>
      </div>
    </div>
  );
};
