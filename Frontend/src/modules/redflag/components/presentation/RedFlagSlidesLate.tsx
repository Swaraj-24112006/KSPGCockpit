import React from 'react';
import { Calendar, Check, Layers, UserCheck } from 'lucide-react';
import { RedFlag, RedFlagRole } from '../../../../types';
import { Badge, Banner, Button, Card, Field, Textarea } from '../../../../ui';

export function RedFlagSlide3RootCause({ redFlag }: { redFlag: RedFlag }) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand" />
            <span>5-Why root cause analysis (executed by Target Person / CFT)</span>
          </h3>
        </div>

        <div className="space-y-2.5">
          {[
            { step: 'Why 1', label: 'Why did the defect occur?', val: redFlag.why1 || 'Process parameter / component slipped below minimum tolerance threshold.' },
            { step: 'Why 2', label: 'Why did the parameter slip?', val: redFlag.why2 || 'Locking collar / clamp vibrated loose during continuous shift operation.' },
            { step: 'Why 3', label: 'Why was it not prevented?', val: redFlag.why3 || 'Preventive maintenance check frequency was weekly rather than daily shift-start.' },
            { step: 'Why 4', label: 'Why did standard control fail?', val: redFlag.why4 || 'No mechanical positive lock pin or sensor interlock installed on station.' },
            { step: 'Root cause', label: 'Systemic root cause (5-Why):', val: redFlag.rootCause5Why || 'Absence of fail-safe poka-yoke sensor interlock and shift-start verification standard.', isRoot: true }
          ].map((row) => (
            <Card
              key={row.step}
              padding="md"
              stripe={row.isRoot ? 'danger' : undefined}
              className="bg-sunken flex items-start gap-3"
            >
              <Badge tone={row.isRoot ? 'danger' : 'neutral'}>{row.step}</Badge>
              <div className="min-w-0">
                <span className="text-xs text-ink-muted block">{row.label}</span>
                <p className="text-xs font-semibold text-ink mt-0.5">{row.val}</p>
              </div>
            </Card>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" stripe="ok" className="space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
              Permanent corrective action / poka-yoke deployed
            </h3>
            <p className="mt-3 text-sm font-medium text-ink leading-relaxed bg-sunken p-4 rounded-md border border-line">
              {redFlag.systematicPermanentAction || 'Implemented mechanical anti-rotation locking pin and PLC limit interlock preventing machine start if torque is outside spec.'}
            </p>
          </div>
          <div className="text-xs text-ink-muted flex justify-between pt-2 border-t border-line">
            <span>Target date: <span className="font-semibold text-ink font-code">{redFlag.targetDate || 'Resolved'}</span></span>
            <span>Owner: <span className="font-semibold text-ink">{redFlag.targetPerson}</span></span>
          </div>
        </Card>

        <Card padding="md" className="space-y-3">
          <h3 className="text-sm font-semibold text-ink border-b border-line pb-2">
            Engineering standardization required
          </h3>
          <div className="space-y-2 pt-1">
            {[
              { label: 'SOP / work instruction revised', checked: redFlag.standardizationUpdates?.sopUpdated ?? true },
              { label: 'PFMEA failure mode updated', checked: redFlag.standardizationUpdates?.pfmeaUpdated ?? true },
              { label: 'Control plan inspection revised', checked: redFlag.standardizationUpdates?.controlPlanUpdated ?? true },
              { label: '1-Point Lesson (OPL) training given', checked: redFlag.standardizationUpdates?.onePointLessonIssued ?? true }
            ].map((item) => (
              <div key={item.label} className="p-2.5 bg-sunken rounded-md border border-line flex items-center justify-between text-xs">
                <span className="font-medium text-ink">{item.label}</span>
                <Badge tone={item.checked ? 'ok' : 'neutral'}>
                  {item.checked ? 'Verified' : 'Pending'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

interface RedFlagSlide4QualityProps {
  redFlag: RedFlag;
  activeRole: RedFlagRole;
  qaNotes: string;
  setQaNotes: (v: string) => void;
  canEditStage4: boolean;
  canLogAudit1Slide: boolean;
  canLogAudit2Slide: boolean;
  canLogAudit3Slide: boolean;
  canApproveContainmentSlide: boolean;
  canStartSustenanceSlide: boolean;
  onUpdateMonthAudit: (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected') => void;
  onVerifyContainment: () => void;
  onStartSustenance: () => void;
  onSwitchQualityRole: () => void;
}

export function RedFlagSlide4Quality({
  redFlag,
  activeRole,
  qaNotes,
  setQaNotes,
  canEditStage4,
  canLogAudit1Slide,
  canLogAudit2Slide,
  canLogAudit3Slide,
  canApproveContainmentSlide,
  canStartSustenanceSlide,
  onUpdateMonthAudit,
  onVerifyContainment,
  onStartSustenance,
  onSwitchQualityRole
}: RedFlagSlide4QualityProps) {
  const checks: {
    month: 1 | 2 | 3;
    title: string;
    defaultSchedule: string;
    status?: string;
    scheduledDate?: string;
    canLog: boolean;
    cta: string;
  }[] = [
    {
      month: 1,
      title: 'Month 1 (30 days)',
      defaultSchedule: '30 days from start',
      status: redFlag.month1Check?.status,
      scheduledDate: redFlag.month1Check?.scheduledDate,
      canLog: canLogAudit1Slide,
      cta: 'Mark Month 1 passed'
    },
    {
      month: 2,
      title: 'Month 2 (60 days)',
      defaultSchedule: '60 days from start',
      status: redFlag.month2Check?.status,
      scheduledDate: redFlag.month2Check?.scheduledDate,
      canLog: canLogAudit2Slide,
      cta: 'Mark Month 2 passed'
    },
    {
      month: 3,
      title: 'Month 3 (90 days)',
      defaultSchedule: '90 days from start',
      status: redFlag.month3Check?.status,
      scheduledDate: redFlag.month3Check?.scheduledDate,
      canLog: canLogAudit3Slide,
      cta: 'Mark Month 3 passed'
    }
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {checks.map((chk) => {
          const passed = chk.status === 'Passed';
          return (
            <Card key={chk.month} padding="md" stripe={passed ? 'ok' : undefined} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">{chk.title}</span>
                <Badge tone={passed ? 'ok' : 'neutral'}>{chk.status || 'Scheduled'}</Badge>
              </div>
              <p className="text-xs text-ink-muted font-code">
                Target: {chk.scheduledDate || chk.defaultSchedule}
              </p>
              {chk.canLog && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={Check}
                  onClick={() => onUpdateMonthAudit(chk.month, 'Passed')}
                  className="w-full"
                >
                  {chk.cta}
                </Button>
              )}
            </Card>
          );
        })}
      </div>

      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3 gap-2">
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-ok" />
            <span>Quality custodian authorization &amp; sign-off panel</span>
          </h3>
          <span className="text-xs text-ink-muted">
            Custodian: <span className="font-semibold text-ink">{redFlag.qaCustodian || '—'}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Quality custodian remarks & verification guidance">
            <Textarea
              rows={2}
              disabled={!canEditStage4}
              value={qaNotes}
              onChange={(e) => setQaNotes(e.target.value)}
              placeholder="Enter QA verification remarks on containment & CAPA effectiveness..."
            />
          </Field>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <Card padding="md" className="bg-sunken">
              <span className="text-xs text-ink-muted block">QA custodian sign</span>
              <span className="font-semibold text-ink mt-1 block">
                {redFlag.approvedByQA || redFlag.qaCustodian || '—'}
              </span>
              <span className="text-xs text-ok-ink block mt-0.5">Authorized signatory</span>
            </Card>
            <Card padding="md" className="bg-sunken">
              <span className="text-xs text-ink-muted block">Plant operations head</span>
              <span className="font-semibold text-ink mt-1 block">
                {redFlag.approvedByProduction || '—'}
              </span>
              <span className="text-xs text-ink-muted block mt-0.5">Joint concurrence</span>
            </Card>
          </div>
        </div>

        {(canApproveContainmentSlide || canStartSustenanceSlide) ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <span className="text-xs text-ink-muted">
              Current QA status: <Badge tone="info">{redFlag.qaCustodianStatus || 'Review Pending'}</Badge>
            </span>

            <div className="flex items-center gap-2">
              {canApproveContainmentSlide && (
                <Button size="sm" variant="secondary" icon={Check} onClick={onVerifyContainment}>
                  Verify containment action
                </Button>
              )}

              {canStartSustenanceSlide && (
                <Button size="sm" variant="primary" icon={Calendar} onClick={onStartSustenance}>
                  Start 3M sustenance
                </Button>
              )}
            </div>
          </div>
        ) : (
          <Banner
            tone="warn"
            action={<Button size="sm" variant="secondary" onClick={onSwitchQualityRole}>Switch to Quality role</Button>}
          >
            Quality Custodian authorization is required to sign off Stage 4. You are viewing as <span className="font-semibold">{activeRole}</span>.
          </Banner>
        )}
      </Card>
    </div>
  );
}
