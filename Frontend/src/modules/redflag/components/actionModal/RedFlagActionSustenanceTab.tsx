import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { RedFlag } from '../../../../types';
import { Badge, Banner, Button, Card, EmptyState, Field, Input } from '../../../../ui';

export function RedFlagActionSustenanceTab({
  redFlag,
  formData,
  setFormData,
  canStartSustenance,
  canLogAudit1,
  canLogAudit2,
  canLogAudit3,
  canEarlyClose,
  canCloseFlag,
  onStartSustenance,
  onUpdateMonthAudit,
  onOpenEarlyClose,
  onCloseFlag
}: {
  redFlag: RedFlag;
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  canStartSustenance: boolean;
  canLogAudit1: boolean;
  canLogAudit2: boolean;
  canLogAudit3: boolean;
  canEarlyClose: boolean;
  canCloseFlag: boolean;
  onStartSustenance: () => void;
  onUpdateMonthAudit: (month: 1 | 2 | 3, status: 'Passed' | 'Recurrence Detected' | 'Pending', observations?: string) => void;
  onOpenEarlyClose: () => void;
  onCloseFlag: () => void;
}) {
  if (!formData.sustenanceStartDate) {
    return (
      <EmptyState
        title={canStartSustenance ? 'Ready for 3-month sustenance' : 'Sustenance monitoring not started'}
        body={
          canStartSustenance
            ? 'Stage 3 Root Cause & CAPA submitted. Start the 90-day 3-month sustenance tracking window while keeping the incident Open.'
            : 'Waiting for Action Owner to complete Stage 2 & 3 before Quality Reviewer can initiate 3-month sustenance.'
        }
        action={canStartSustenance ? (
          <Button variant="primary" icon={Check} onClick={onStartSustenance}>
            Start 3-month sustenance
          </Button>
        ) : undefined}
      />
    );
  }

  const months: {
    month: 1 | 2 | 3;
    title: string;
    defaultDate: string;
    check: any;
    enabled: boolean;
  }[] = [
    {
      month: 1,
      title: 'Month 1 (30 days)',
      defaultDate: '30 days from start',
      check: formData.month1Check,
      enabled: canLogAudit1
    },
    {
      month: 2,
      title: 'Month 2 (60 days)',
      defaultDate: '60 days from start',
      check: formData.month2Check,
      enabled: canLogAudit2 && formData.month1Check?.status === 'Passed'
    },
    {
      month: 3,
      title: 'Month 3 (90 days)',
      defaultDate: '90 days from start',
      check: formData.month3Check,
      enabled: canLogAudit3 && formData.month2Check?.status === 'Passed'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pb-2 border-b border-line">
        <div>Sustenance started: <span className="font-code font-semibold text-ink">{formData.sustenanceStartDate}</span></div>
        <div>QA custodian: <span className="font-semibold text-ink">{formData.qaCustodian}</span></div>
        <div>Status: <Badge tone="info">{formData.status.replace('-', ' ')}</Badge></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {months.map((m) => {
          const passed = m.check?.status === 'Passed';
          const recurrence = m.check?.status === 'Recurrence Detected';
          return (
            <Card key={m.month} padding="md" stripe={passed ? 'ok' : recurrence ? 'danger' : undefined} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">{m.title}</span>
                <Badge tone={passed ? 'ok' : recurrence ? 'danger' : 'neutral'}>
                  {m.check?.status || 'Pending'}
                </Badge>
              </div>
              <p className="text-xs text-ink-muted font-code">
                Target date: {m.check?.scheduledDate || m.defaultDate}
              </p>
              {m.check?.auditDate && (
                <p className="text-xs text-ink-muted">
                  Audited: {m.check.auditDate} by {m.check.auditor}
                </p>
              )}
              <div className="pt-2 flex flex-col gap-1.5">
                <Button
                  size="sm"
                  variant="primary"
                  icon={Check}
                  disabled={!m.enabled}
                  onClick={() => onUpdateMonthAudit(m.month, 'Passed')}
                  className="w-full"
                >
                  Mark Month {m.month} passed
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={AlertTriangle}
                  disabled={!m.enabled}
                  onClick={() => onUpdateMonthAudit(m.month, 'Recurrence Detected', `Recurrence observed during Month ${m.month} inspection.`)}
                  className="w-full"
                >
                  Flag recurrence
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card padding="md" className="space-y-4">
        <h4 className="text-sm font-semibold text-ink">QA custodian closure authorization</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="QA custodian sign-off">
            <Input
              type="text"
              value={formData.approvedByQA || formData.qaCustodian}
              onChange={(e) => setFormData({ ...formData, approvedByQA: e.target.value })}
            />
          </Field>
          <Field label="Plant operations head sign-off">
            <Input
              type="text"
              value={formData.approvedByProduction || ''}
              placeholder="Plant operations head sign-off"
              onChange={(e) => setFormData({ ...formData, approvedByProduction: e.target.value })}
            />
          </Field>
        </div>

        <Banner
          tone={formData.sustenanceAchieved ? 'ok' : 'warn'}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {canEarlyClose && redFlag.status !== 'Closed' && (
                <Button size="sm" variant="secondary" onClick={onOpenEarlyClose}>
                  Override early closure
                </Button>
              )}
              {canCloseFlag && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={Check}
                  disabled={!formData.sustenanceAchieved}
                  onClick={onCloseFlag}
                >
                  Approve sustenance &amp; close
                </Button>
              )}
            </div>
          }
        >
          {formData.sustenanceAchieved
            ? '3-month sustenance achieved. Ready for official closure.'
            : 'Incident remains Open until Month 1, Month 2, and Month 3 sustenance checks pass.'}
        </Banner>
      </Card>
    </div>
  );
}
