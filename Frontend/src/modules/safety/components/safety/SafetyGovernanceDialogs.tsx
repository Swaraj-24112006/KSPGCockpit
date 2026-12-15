import React from 'react';
import { Badge, Button, Card, Dialog, Field, Input, Select, Textarea } from '../../../../ui';
import {
  AccidentReport,
  NearMissReport,
  SafetyAuditLog,
  SafetyCommitteePolicy,
  SafetyNotification,
  SafetyObservation,
  SafetyReviewDecision,
  SafetyRole,
} from '../../types';

export type GovernanceRecordKind = 'observation' | 'nearmiss' | 'accident';

export interface GovernanceQueueItem {
  kind: GovernanceRecordKind;
  id: string;
  code: string;
  title: string;
  location: string;
  reporter: string;
  status: string;
  reviewStatus: string;
  dueDate: string;
  createdAt: string;
  raw: any;
}

export function buildGovernanceQueueItems(
  observations: SafetyObservation[],
  nearMisses: NearMissReport[],
  accidents: AccidentReport[],
  safetyRole: SafetyRole,
  filterMode: 'all' | 'pending' | 'clarification' | 'drafts' | 'overdue'
): GovernanceQueueItem[] {
  const todayStr = new Date().toISOString().split('T')[0];
  const items: GovernanceQueueItem[] = [];

  observations.forEach((o) => {
    items.push({
      kind: 'observation',
      id: o.id,
      code: `SO #${o.srNo}`,
      title: o.beforeCondition || 'Safety observation',
      location: `${o.minifactory} — ${o.station}`,
      reporter: o.raisedBy,
      status: o.status,
      reviewStatus: o.reviewStatus || 'Pending Committee Review',
      dueDate: o.dueDate || o.targetDate || '',
      createdAt: o.createdAt,
      raw: o,
    });
  });

  nearMisses.forEach((n) => {
    items.push({
      kind: 'nearmiss',
      id: n.id,
      code: `NM #${n.srNo}`,
      title: n.briefDescription || 'Near miss report',
      location: `${n.deptPlant} — ${n.exactLocation}`,
      reporter: n.incidentReportedBy,
      status: n.status,
      reviewStatus: n.reviewStatus || 'Pending Committee Review',
      dueDate: n.actionTargetDate || '',
      createdAt: n.createdAt,
      raw: n,
    });
  });

  if (safetyRole !== 'initiator') {
    accidents.forEach((a) => {
      items.push({
        kind: 'accident',
        id: a.id,
        code: `ACC ${a.recordNo}`,
        title: `${a.natureOfInjury || 'Injury'} (${a.bodyPartInjured || 'Unspecified'})`,
        location: `${a.division} — ${a.exactSite || a.department}`,
        reporter: a.medicalOfficerName,
        status: a.status,
        reviewStatus: a.reviewStatus || 'Pending Committee Review',
        dueDate: a.investigationDate || '',
        createdAt: a.createdAt,
        raw: a,
      });
    });
  }

  return items.filter((it) => {
    if (filterMode === 'pending') return it.reviewStatus === 'Pending Committee Review';
    if (filterMode === 'clarification') {
      const medClar = it.kind === 'accident' && (it.raw as AccidentReport).medicalClarificationRequested;
      return it.reviewStatus === 'Clarification Requested' || it.reviewStatus === 'Changes Recommended' || medClar;
    }
    if (filterMode === 'drafts') return it.reviewStatus === 'Draft';
    if (filterMode === 'overdue') {
      return it.status !== 'Closed' && it.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(it.dueDate) && it.dueDate < todayStr;
    }
    return true;
  });
}

export function GovernanceNotificationsCard({
  notifications,
  onMarkNotificationsRead,
}: {
  notifications: SafetyNotification[];
  onMarkNotificationsRead: (id?: string) => Promise<void>;
}) {
  if (notifications.length === 0) return null;
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Badge tone="info">{notifications.length} unread</Badge>
          <span className="text-sm font-medium text-ink">Safety workflow notifications</span>
        </div>
        <Button size="sm" variant="secondary" onClick={() => onMarkNotificationsRead()}>
          Mark all read
        </Button>
      </div>
      <div className="space-y-1.5">
        {notifications.slice(0, 4).map((n) => (
          <div key={n.id} className="flex items-center justify-between gap-3 rounded-md bg-sunken px-3 py-2 text-xs text-ink">
            <span>{n.message}</span>
            <Button size="sm" variant="ghost" onClick={() => onMarkNotificationsRead(n.id)}>
              Dismiss
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

export interface SafetyGovernanceDialogsProps {
  reviewTarget: GovernanceQueueItem | null;
  setReviewTarget: (item: GovernanceQueueItem | null) => void;
  reviewDecision: SafetyReviewDecision;
  setReviewDecision: (d: SafetyReviewDecision) => void;
  reviewRemarks: string;
  setReviewRemarks: (s: string) => void;
  onCastCommitteeDecision: (payload: {
    recordType: GovernanceRecordKind;
    recordId: string;
    decision: SafetyReviewDecision;
    remarks: string;
  }) => Promise<void>;

  clarifyTarget: { item: GovernanceQueueItem; mode: 'request' | 'respond' } | null;
  setClarifyTarget: (v: { item: GovernanceQueueItem; mode: 'request' | 'respond' } | null) => void;
  clarifyText: string;
  setClarifyText: (s: string) => void;
  onRequestClarification: (kind: GovernanceRecordKind, id: string, note: string) => Promise<void>;
  onRespondClarification: (kind: GovernanceRecordKind, id: string, response: string) => Promise<void>;

  reopenTarget: GovernanceQueueItem | null;
  setReopenTarget: (item: GovernanceQueueItem | null) => void;
  reopenReason: string;
  setReopenReason: (s: string) => void;
  onReopenRecord: (kind: GovernanceRecordKind, id: string, reason: string) => Promise<void>;

  closeTarget: GovernanceQueueItem | null;
  setCloseTarget: (item: GovernanceQueueItem | null) => void;
  closeOverrideReason: string;
  setCloseOverrideReason: (s: string) => void;
  onCloseRecord: (kind: GovernanceRecordKind, id: string, overrideReason?: string) => Promise<void>;

  assignTarget: GovernanceQueueItem | null;
  setAssignTarget: (item: GovernanceQueueItem | null) => void;
  assignUsernamesText: string;
  setAssignUsernamesText: (s: string) => void;
  onAssignReviewers: (kind: GovernanceRecordKind, id: string, reviewers: { username: string; name?: string }[]) => Promise<void>;

  policyOpen: boolean;
  setPolicyOpen: (open: boolean) => void;
  quorumInput: string;
  setQuorumInput: (s: string) => void;
  ruleInput: 'majority' | 'unanimous' | 'any_one';
  setRuleInput: (r: 'majority' | 'unanimous' | 'any_one') => void;
  visInput: 'transparent' | 'after_vote';
  setVisInput: (v: 'transparent' | 'after_vote') => void;
  reviewersInput: string;
  setReviewersInput: (s: string) => void;
  onUpdatePolicy: (payload: Partial<SafetyCommitteePolicy>) => Promise<void>;

  auditOpen: boolean;
  setAuditOpen: (open: boolean) => void;
  auditLogs: SafetyAuditLog[];

  runAction: (fn: () => Promise<void>, successMsg: string) => Promise<void>;
}

export function SafetyGovernanceDialogs(props: SafetyGovernanceDialogsProps) {
  const {
    reviewTarget, setReviewTarget, reviewDecision, setReviewDecision, reviewRemarks, setReviewRemarks, onCastCommitteeDecision,
    clarifyTarget, setClarifyTarget, clarifyText, setClarifyText, onRequestClarification, onRespondClarification,
    reopenTarget, setReopenTarget, reopenReason, setReopenReason, onReopenRecord,
    closeTarget, setCloseTarget, closeOverrideReason, setCloseOverrideReason, onCloseRecord,
    assignTarget, setAssignTarget, assignUsernamesText, setAssignUsernamesText, onAssignReviewers,
    policyOpen, setPolicyOpen, quorumInput, setQuorumInput, ruleInput, setRuleInput, visInput, setVisInput, reviewersInput, setReviewersInput, onUpdatePolicy,
    auditOpen, setAuditOpen, auditLogs,
    runAction,
  } = props;

  return (
    <>
      <Dialog
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Submit review decision — ${reviewTarget?.code || ''}`}
      >
        <div className="space-y-4">
          <Field label="Review decision">
            <Select value={reviewDecision} onChange={(e) => setReviewDecision(e.target.value as SafetyReviewDecision)}>
              <option value="Approve">Approve</option>
              <option value="Request Clarification">Request clarification</option>
              <option value="Recommend Changes">Recommend changes</option>
              <option value="Reject">Reject</option>
            </Select>
          </Field>
          <Field label="Reviewer remarks">
            <Textarea
              rows={3}
              value={reviewRemarks}
              onChange={(e) => setReviewRemarks(e.target.value)}
              placeholder="Explain your assessment, requested evidence, or conditions..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReviewTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!reviewTarget) return;
                await runAction(
                  () => onCastCommitteeDecision({ recordType: reviewTarget.kind, recordId: reviewTarget.id, decision: reviewDecision, remarks: reviewRemarks }),
                  'Committee review decision recorded.'
                );
                setReviewTarget(null);
              }}
            >
              Save decision
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(clarifyTarget)}
        onClose={() => setClarifyTarget(null)}
        title={clarifyTarget?.mode === 'request' ? `Request clarification — ${clarifyTarget?.item.code}` : `Submit clarification — ${clarifyTarget?.item.code}`}
      >
        <div className="space-y-4">
          <Field label={clarifyTarget?.mode === 'request' ? 'Clarification requested' : 'Clarification response'}>
            <Textarea
              rows={4}
              value={clarifyText}
              onChange={(e) => setClarifyText(e.target.value)}
              placeholder={clarifyTarget?.mode === 'request' ? 'Describe what additional detail or evidence is needed...' : 'Provide the requested clarification or fitness-for-duty update...'}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setClarifyTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!clarifyTarget || !clarifyText.trim()) return;
                const { item, mode } = clarifyTarget;
                if (mode === 'request') {
                  await runAction(() => onRequestClarification(item.kind, item.id, clarifyText.trim()), 'Clarification request sent.');
                } else {
                  await runAction(() => onRespondClarification(item.kind, item.id, clarifyText.trim()), 'Clarification response submitted.');
                }
                setClarifyTarget(null);
              }}
            >
              {clarifyTarget?.mode === 'request' ? 'Send request' : 'Submit response'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={Boolean(reopenTarget)} onClose={() => setReopenTarget(null)} title={`Reopen safety case — ${reopenTarget?.code || ''}`}>
        <div className="space-y-4">
          <Field label="Audit reason for reopening">
            <Textarea rows={3} value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} placeholder="Reason will be recorded in the safety audit log..." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReopenTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!reopenTarget || !reopenReason.trim()) return;
                await runAction(() => onReopenRecord(reopenTarget.kind, reopenTarget.id, reopenReason.trim()), 'Record reopened for correction.');
                setReopenTarget(null);
              }}
            >
              Reopen record
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={Boolean(closeTarget)} onClose={() => setCloseTarget(null)} title={`Close safety case — ${closeTarget?.code || ''}`}>
        <div className="space-y-4">
          <div className="text-sm text-ink">Committee outcome: <strong>{closeTarget?.reviewStatus || 'Pending'}</strong></div>
          {closeTarget?.reviewStatus !== 'Approved' && (
            <Field label="Exception override reason (required if committee approval not yet complete)">
              <Textarea rows={3} value={closeOverrideReason} onChange={(e) => setCloseOverrideReason(e.target.value)} placeholder="Document justification for coordinator closure override..." />
            </Field>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCloseTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!closeTarget) return;
                await runAction(() => onCloseRecord(closeTarget.kind, closeTarget.id, closeOverrideReason.trim()), 'Safety record closed.');
                setCloseTarget(null);
              }}
            >
              Confirm closure
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title={`Assign committee reviewers — ${assignTarget?.code || ''}`}>
        <div className="space-y-4">
          <Field label="Reviewer usernames (comma-separated, leave blank for shared queue)">
            <Input value={assignUsernamesText} onChange={(e) => setAssignUsernamesText(e.target.value)} placeholder="e.g. rev_one, rev_two" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAssignTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                if (!assignTarget) return;
                const list = assignUsernamesText.split(',').map((s) => s.trim()).filter(Boolean).map((u) => ({ username: u, name: u }));
                await runAction(() => onAssignReviewers(assignTarget.kind, assignTarget.id, list), 'Committee reviewers updated.');
                setAssignTarget(null);
              }}
            >
              Save assignment
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={policyOpen} onClose={() => setPolicyOpen(false)} title="Configure review committee policy">
        <div className="space-y-4">
          <Field label="Minimum quorum count">
            <Input type="number" min={1} value={quorumInput} onChange={(e) => setQuorumInput(e.target.value)} />
          </Field>
          <Field label="Approval aggregation rule">
            <Select value={ruleInput} onChange={(e) => setRuleInput(e.target.value as 'majority' | 'unanimous' | 'any_one')}>
              <option value="majority">Majority</option>
              <option value="unanimous">Unanimous</option>
              <option value="any_one">Any single approval</option>
            </Select>
          </Field>
          <Field label="Peer decision visibility">
            <Select value={visInput} onChange={(e) => setVisInput(e.target.value as 'transparent' | 'after_vote')}>
              <option value="after_vote">Hidden until reviewer casts vote</option>
              <option value="transparent">Transparent to all committee members</option>
            </Select>
          </Field>
          <Field label="Eligible committee usernames (comma-separated)">
            <Input value={reviewersInput} onChange={(e) => setReviewersInput(e.target.value)} placeholder="rev_one, rev_two, rev_three" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPolicyOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={async () => {
                const reviewers = reviewersInput.split(',').map((s) => s.trim()).filter(Boolean).map((u) => ({ username: u, name: u }));
                await runAction(
                  () => onUpdatePolicy({ quorumCount: Math.max(1, parseInt(quorumInput, 10) || 1), approvalRule: ruleInput, decisionVisibility: visInput, eligibleReviewers: reviewers }),
                  'Committee policy saved.'
                );
                setPolicyOpen(false);
              }}
            >
              Save policy
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={auditOpen} onClose={() => setAuditOpen(false)} title="Safety workflow audit trail">
        <div className="max-h-96 overflow-y-auto space-y-2">
          {auditLogs.length === 0 ? (
            <div className="text-sm text-ink-muted">No audit events recorded yet.</div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="rounded-md border border-line bg-sunken p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">{log.action}</span>
                  <span className="text-ink-muted">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
                <div className="text-ink-muted">
                  Actor: <strong className="text-ink">{log.actorUsername}</strong> ({log.actorRole}) • Target: {log.recordType}:{log.recordId}
                </div>
              </div>
            ))
          )}
        </div>
      </Dialog>
    </>
  );
}
