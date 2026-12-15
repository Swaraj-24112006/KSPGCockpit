import React from 'react';
import { ExternalLink } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Button, Card, Checkbox, Field, Input, Textarea } from '../../../../ui';

export function RedFlagActionEscalationTab({
  redFlag,
  isEscalating,
  onNavigateToModule,
  onEscalatePPSR,
  onConvertKaizen,
  onLinkFiveS
}: {
  redFlag: RedFlag;
  isEscalating: string | null;
  onNavigateToModule?: (moduleKey: string) => void;
  onEscalatePPSR: () => void;
  onConvertKaizen: () => void;
  onLinkFiveS: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card padding="md" className="flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <Badge tone="info">8D</Badge>
            <h4 className="text-sm font-semibold text-ink">PPSR (8D problem solving)</h4>
          </div>
          <div>
            {redFlag.linkedPpsrId ? (
              <div className="p-2.5 bg-sunken border border-line rounded-md text-xs space-y-1.5">
                <Badge tone="info">Linked PPSR active</Badge>
                <div className="font-code font-semibold text-ink">{redFlag.linkedPpsrNo || redFlag.linkedPpsrId}</div>
                {onNavigateToModule && (
                  <Button size="sm" variant="ghost" onClick={() => onNavigateToModule('ppsr')}>
                    <span>Open PPSR module</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            ) : (
              <Button
                variant="primary"
                loading={isEscalating === 'ppsr'}
                onClick={onEscalatePPSR}
                className="w-full"
              >
                {isEscalating === 'ppsr' ? 'Spawning 8D...' : 'Escalate to PPSR 8D'}
              </Button>
            )}
          </div>
        </Card>

        <Card padding="md" className="flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <Badge tone="neutral">KZ</Badge>
            <h4 className="text-sm font-semibold text-ink">Kaizen improvement sheet</h4>
          </div>
          <div>
            {redFlag.linkedKaizenId ? (
              <div className="p-2.5 bg-sunken border border-line rounded-md text-xs space-y-1.5">
                <Badge tone="info">Linked Kaizen active</Badge>
                <div className="font-code font-semibold text-ink">{redFlag.linkedKaizenNo || redFlag.linkedKaizenId}</div>
                {onNavigateToModule && (
                  <Button size="sm" variant="ghost" onClick={() => onNavigateToModule('kaizen')}>
                    <span>Open Kaizen module</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            ) : (
              <Button
                variant="secondary"
                loading={isEscalating === 'kaizen'}
                onClick={onConvertKaizen}
                className="w-full"
              >
                {isEscalating === 'kaizen' ? 'Generating Kaizen...' : 'Convert to Kaizen'}
              </Button>
            )}
          </div>
        </Card>

        <Card padding="md" className="flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <Badge tone="neutral">5S</Badge>
            <h4 className="text-sm font-semibold text-ink">5S red tag / SOC log</h4>
          </div>
          <div>
            {redFlag.linkedFiveSRedTagId ? (
              <div className="p-2.5 bg-sunken border border-line rounded-md text-xs space-y-1.5">
                <Badge tone="info">Linked 5S item active</Badge>
                <div className="font-code font-semibold text-ink">{redFlag.linkedFiveSRedTagNo || redFlag.linkedFiveSRedTagId}</div>
                {onNavigateToModule && (
                  <Button size="sm" variant="ghost" onClick={() => onNavigateToModule('fives')}>
                    <span>Open 5S module</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            ) : (
              <Button
                variant="secondary"
                loading={isEscalating === 'fives'}
                onClick={onLinkFiveS}
                className="w-full"
              >
                {isEscalating === 'fives' ? 'Linking 5S...' : 'Link to 5S red tag'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function RedFlagActionRcaTab({
  formData,
  setFormData
}: {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}) {
  return (
    <div className="space-y-6">
      <Card padding="md" className="space-y-3">
        <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
          5-Why root cause drill-down
        </h4>
        <div className="space-y-3">
          <Field label="Why 1 (primary symptom)">
            <Input type="text" value={formData.why1} onChange={(e) => setFormData({ ...formData, why1: e.target.value })} placeholder="Why did the defect occur at the station?" />
          </Field>
          <Field label="Why 2">
            <Input type="text" value={formData.why2} onChange={(e) => setFormData({ ...formData, why2: e.target.value })} placeholder="Why did that condition occur?" />
          </Field>
          <Field label="Why 3">
            <Input type="text" value={formData.why3} onChange={(e) => setFormData({ ...formData, why3: e.target.value })} placeholder="Why was it not prevented?" />
          </Field>
          <Field label="Why 4">
            <Input type="text" value={formData.why4} onChange={(e) => setFormData({ ...formData, why4: e.target.value })} placeholder="Why did standard or control check fail?" />
          </Field>
          <Card padding="md" stripe="danger" className="bg-sunken">
            <Field label="Root cause statement (Why 5)">
              <Input type="text" value={formData.rootCause5Why} onChange={(e) => setFormData({ ...formData, rootCause5Why: e.target.value })} placeholder="Systemic / technical root cause" />
            </Field>
          </Card>
        </div>
      </Card>

      <Card padding="md" className="space-y-4">
        <h4 className="text-sm font-semibold text-ink border-b border-line pb-2">
          Permanent corrective action (CAPA)
        </h4>
        <Field label="Systematic countermeasure deployed">
          <Textarea
            rows={3}
            value={formData.systematicPermanentAction}
            onChange={(e) => setFormData({ ...formData, systematicPermanentAction: e.target.value })}
            placeholder="Specify engineering poka-yoke, sensor interlock, tooling modification, or automated inspection..."
          />
        </Field>

        <Card padding="md" className="bg-sunken space-y-2.5">
          <span className="text-xs font-semibold text-ink block">Engineering standardization required</span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Checkbox label="SOP updated" checked={formData.sopUpdated} onChange={(e) => setFormData({ ...formData, sopUpdated: e.target.checked })} />
            <Checkbox label="PFMEA revised" checked={formData.pfmeaUpdated} onChange={(e) => setFormData({ ...formData, pfmeaUpdated: e.target.checked })} />
            <Checkbox label="Control plan updated" checked={formData.controlPlanUpdated} onChange={(e) => setFormData({ ...formData, controlPlanUpdated: e.target.checked })} />
            <Checkbox label="1-Point Lesson (OPL)" checked={formData.onePointLessonIssued} onChange={(e) => setFormData({ ...formData, onePointLessonIssued: e.target.checked })} />
          </div>
        </Card>
      </Card>
    </div>
  );
}
