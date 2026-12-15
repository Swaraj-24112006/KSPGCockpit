import React from 'react';
import { Layers, Lock, Save } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Banner, Button, Card, Checkbox, EmptyState, Field, Input, Textarea } from '../../../../ui';

interface RedFlagStage3FormProps {
  activeFlag: RedFlag | null;
  why1: string;
  setWhy1: (v: string) => void;
  why2: string;
  setWhy2: (v: string) => void;
  why3: string;
  setWhy3: (v: string) => void;
  why4: string;
  setWhy4: (v: string) => void;
  rootCause5Why: string;
  setRootCause5Why: (v: string) => void;
  systematicPermanentAction: string;
  setSystematicPermanentAction: (v: string) => void;
  sopUpdated: boolean;
  setSopUpdated: (v: boolean) => void;
  pfmeaUpdated: boolean;
  setPfmeaUpdated: (v: boolean) => void;
  controlPlanUpdated: boolean;
  setControlPlanUpdated: (v: boolean) => void;
  onePointLessonIssued: boolean;
  setOnePointLessonIssued: (v: boolean) => void;
  error: string | null;
  isRcaAuthorized: boolean;
  canSaveDraft: boolean;
  isSavingDraft: boolean;
  loadRcaPreset: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function RedFlagStage3Form(p: RedFlagStage3FormProps) {
  return (
    <form onSubmit={p.onSubmit} className="p-6 sm:p-8 space-y-6">
      <Card padding="md" stripe="brand">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <Layers className="w-5 h-5 text-brand shrink-0 mt-0.5" />
            <div>
              <span className="text-sm font-semibold text-ink block">
                Stage 3: 5-Why root cause &amp; permanent corrective action (CAPA)
              </span>
              <span className="text-xs text-ink-muted block">
                Document technical root cause drill-down and standardization updates before QA review.
              </span>
            </div>
          </div>

          <Button size="sm" variant="secondary" onClick={p.loadRcaPreset}>
            Load 5-Why &amp; CAPA preset
          </Button>
        </div>
      </Card>

      {p.activeFlag ? (
        <>
          <Card padding="md" className="bg-sunken space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-3">
              5-Why root cause drill-down
            </h3>

            <div className="space-y-3">
              <Field label="Why 1 (immediate symptom)">
                <Input type="text" value={p.why1} onChange={(e) => p.setWhy1(e.target.value)} placeholder="Why did the defect occur at the station?" />
              </Field>
              <Field label="Why 2 (condition / mechanism)">
                <Input type="text" value={p.why2} onChange={(e) => p.setWhy2(e.target.value)} placeholder="Why did that mechanical/process condition arise?" />
              </Field>
              <Field label="Why 3 (control / standard gap)">
                <Input type="text" value={p.why3} onChange={(e) => p.setWhy3(e.target.value)} placeholder="Why did current inspection/check standard fail to prevent it?" />
              </Field>
              <Field label="Why 4 (fail-safe absence)">
                <Input type="text" value={p.why4} onChange={(e) => p.setWhy4(e.target.value)} placeholder="Why was there no poka-yoke or automatic cut-off?" />
              </Field>
              <Card padding="md" stripe="danger">
                <Field label="Final systemic root cause statement (Why 5)" required>
                  <Input type="text" required value={p.rootCause5Why} onChange={(e) => p.setRootCause5Why(e.target.value)} placeholder="Final systemic and engineering root cause..." />
                </Field>
              </Card>
            </div>
          </Card>

          <Card padding="md" className="bg-sunken space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-3">
              Permanent corrective action (CAPA) &amp; standardization
            </h3>

            <Field label="Permanent corrective action / poka-yoke deployed" required>
              <Textarea
                required
                rows={3}
                value={p.systematicPermanentAction}
                onChange={(e) => p.setSystematicPermanentAction(e.target.value)}
                placeholder="Specify physical poka-yoke, sensor interlock, tooling modification, or automated inspection deployed..."
              />
            </Field>

            <Card padding="md" className="space-y-2.5">
              <span className="text-xs font-semibold text-ink block">
                Engineering standardization required
              </span>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Checkbox label="SOP updated" checked={p.sopUpdated} onChange={(e) => p.setSopUpdated(e.target.checked)} />
                <Checkbox label="PFMEA revised" checked={p.pfmeaUpdated} onChange={(e) => p.setPfmeaUpdated(e.target.checked)} />
                <Checkbox label="Control plan revised" checked={p.controlPlanUpdated} onChange={(e) => p.setControlPlanUpdated(e.target.checked)} />
                <Checkbox label="OPL training given" checked={p.onePointLessonIssued} onChange={(e) => p.setOnePointLessonIssued(e.target.checked)} />
              </div>
            </Card>
          </Card>

          {p.error && (
            <Banner tone="danger" title="CAPA validation error">
              {p.error}
            </Banner>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-line gap-3">
            <Button variant="secondary" onClick={p.onBack}>
              Back to Stage 2
            </Button>

            {p.isRcaAuthorized ? (
              <div className="flex flex-wrap items-center gap-2">
                {p.canSaveDraft && (
                  <Button
                    variant="secondary"
                    icon={Save}
                    loading={p.isSavingDraft}
                    onClick={p.onSaveDraft}
                  >
                    {p.isSavingDraft ? 'Saving draft...' : 'Save progress draft'}
                  </Button>
                )}
                <Button type="submit" variant="primary" icon={Layers}>
                  Submit Stage 3 CAPA
                </Button>
              </div>
            ) : (
              <Badge tone="neutral">
                <Lock className="w-3.5 h-3.5" />
                <span>Read-only: assigned Action Owner ({p.activeFlag.targetPerson}) submits Stage 3 CAPA.</span>
              </Badge>
            )}
          </div>
        </>
      ) : (
        <EmptyState
          title="No Red Flag selected"
          body="Select an incident in Stage 2 first before completing root cause analysis."
          action={<Button variant="secondary" onClick={p.onBack}>Go to Stage 2</Button>}
        />
      )}
    </form>
  );
}
