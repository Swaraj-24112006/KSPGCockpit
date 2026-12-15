import React from 'react';
import { History, RotateCcw, UserPlus } from 'lucide-react';
import { DepartmentLookup, EmployeeLookup, RedFlag, RedFlagAuditLogEntry, RedFlagComment } from '../../../../types';
import { Badge, Banner, Button, Card, Dialog, EmptyState, Field, Input, Select, Spinner, Textarea } from '../../../../ui';

function commentTone(type: RedFlagComment['commentType']): 'danger' | 'warn' | 'info' | 'ok' {
  if (type === 'RETURN_FEEDBACK') return 'danger';
  if (type === 'CLARIFICATION_REQUEST') return 'warn';
  if (type === 'QUALITY_OBSERVATION') return 'info';
  return 'ok';
}

export function RedFlagActionCommentsTab({
  redFlag,
  commentsList,
  canComment,
  newCommentType,
  setNewCommentType,
  newCommentBody,
  setNewCommentBody,
  isPostingComment,
  serverModuleRole,
  isCoordinator,
  onPostComment
}: {
  redFlag: RedFlag;
  commentsList: RedFlagComment[];
  canComment: boolean;
  newCommentType: RedFlagComment['commentType'];
  setNewCommentType: (v: RedFlagComment['commentType']) => void;
  newCommentBody: string;
  setNewCommentBody: (v: string) => void;
  isPostingComment: boolean;
  serverModuleRole: string;
  isCoordinator: boolean;
  onPostComment: (e: React.FormEvent) => void;
}) {
  return (
    <div className="space-y-5">
      <Banner
        tone="info"
        title="Workflow comments, observations & clarifications"
        action={redFlag.clarificationRequested ? <Badge tone="warn">Clarification requested</Badge> : undefined}
      >
        Initiators can reply to clarifications, Action Owners view QA return feedback, and Quality Reviewers record verification notes.
      </Banner>

      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
        {commentsList.length === 0 ? (
          <EmptyState
            title="No comments posted yet"
            body="Add an observation, clarification request, or status note below."
          />
        ) : (
          commentsList.map((c) => (
            <Card key={c.id} padding="md" className="bg-sunken space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{c.authorName}</span>
                  <Badge tone="neutral">{c.authorRole}</Badge>
                  <Badge tone={commentTone(c.commentType)}>{c.commentType.replace(/_/g, ' ')}</Badge>
                </div>
                <span className="text-ink-muted font-code">{new Date(c.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-xs text-ink leading-relaxed">{c.body}</p>
            </Card>
          ))
        )}
      </div>

      {canComment && (
        <Card padding="md">
          <form onSubmit={onPostComment} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">Add comment / response</span>
              <div className="w-64">
                <Select
                  value={newCommentType}
                  onChange={(e) => setNewCommentType(e.target.value as RedFlagComment['commentType'])}
                >
                  <option value="COMMENT">General comment</option>
                  <option value="CLARIFICATION_RESPONSE">Clarification response</option>
                  {(serverModuleRole === 'quality_reviewer' || isCoordinator) && (
                    <>
                      <option value="QUALITY_OBSERVATION">Quality observation</option>
                      <option value="CLARIFICATION_REQUEST">Request initiator / owner clarification</option>
                    </>
                  )}
                  {isCoordinator && <option value="COORDINATOR_NOTE">Coordinator note</option>}
                </Select>
              </div>
            </div>
            <Textarea
              rows={3}
              value={newCommentBody}
              onChange={(e) => setNewCommentBody(e.target.value)}
              placeholder="Write your clarification, QA observation, or update..."
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                loading={isPostingComment}
                disabled={!newCommentBody.trim()}
              >
                {isPostingComment ? 'Posting...' : 'Post comment'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

export function RedFlagActionGovernanceTab({
  redFlag,
  departments,
  employees,
  canReassign,
  reassignTargetDept,
  setReassignTargetDept,
  reassignTargetPerson,
  setReassignTargetPerson,
  reassignReason,
  setReassignReason,
  onCoordinatorReassign,
  canReopen,
  reopenTargetStatus,
  setReopenTargetStatus,
  reopenReason,
  setReopenReason,
  onCoordinatorReopen,
  canViewAuditLogs,
  loadingAuditLogs,
  auditLogs
}: {
  redFlag: RedFlag;
  departments: DepartmentLookup[];
  employees: EmployeeLookup[];
  canReassign: boolean;
  reassignTargetDept: string;
  setReassignTargetDept: (v: string) => void;
  reassignTargetPerson: string;
  setReassignTargetPerson: (v: string) => void;
  reassignReason: string;
  setReassignReason: (v: string) => void;
  onCoordinatorReassign: () => void;
  canReopen: boolean;
  reopenTargetStatus: string;
  setReopenTargetStatus: (v: string) => void;
  reopenReason: string;
  setReopenReason: (v: string) => void;
  onCoordinatorReopen: () => void;
  canViewAuditLogs: boolean;
  loadingAuditLogs: boolean;
  auditLogs: RedFlagAuditLogEntry[];
}) {
  return (
    <div className="space-y-6">
      {canReassign && (
        <Card padding="md" stripe="danger" className="space-y-3">
          <h4 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-danger" />
            <span>Coordinator: Reassign action owner / target department</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select value={reassignTargetDept} onChange={(e) => setReassignTargetDept(e.target.value)}>
              <option value="">Keep current department ({redFlag.targetDepartment})</option>
              {departments.filter((d) => d.canBeTarget !== false).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Select value={reassignTargetPerson} onChange={(e) => setReassignTargetPerson(e.target.value)}>
              <option value="">Select new action owner...</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.label} ({emp.department})</option>
              ))}
            </Select>
            <Input
              type="text"
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              placeholder="Reassignment reason (audit logged)"
            />
          </div>
          <div className="flex justify-end">
            <Button variant="danger" onClick={onCoordinatorReassign}>
              Confirm reassignment
            </Button>
          </div>
        </Card>
      )}

      {canReopen && (
        <Card padding="md" stripe="warn" className="space-y-3">
          <h4 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4 text-warn" />
            <span>Coordinator: Authorize record reopen (reason required)</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Select value={reopenTargetStatus} onChange={(e) => setReopenTargetStatus(e.target.value)}>
              <option value="Open">Reopen to Stage 1/2 (Open)</option>
              <option value="Contained">Reopen to Contained</option>
              <option value="In-Progress">Reopen to In-Progress (Stage 3)</option>
            </Select>
            <div className="md:col-span-2">
              <Input
                type="text"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder="Mandatory justification reason for reopening..."
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" onClick={onCoordinatorReopen}>
              Authorize reopen
            </Button>
          </div>
        </Card>
      )}

      {canViewAuditLogs && (
        <Card padding="md" className="space-y-3">
          <h4 className="text-sm font-semibold text-ink flex items-center gap-1.5">
            <History className="w-4 h-4 text-ink-muted" />
            <span>Red Flag audit trail ({auditLogs.length})</span>
          </h4>
          {loadingAuditLogs ? (
            <div className="flex items-center gap-2 text-xs text-ink-muted p-4">
              <Spinner />
              <span>Loading audit history...</span>
            </div>
          ) : auditLogs.length === 0 ? (
            <EmptyState
              title="No audit history recorded"
              body="Workflow state changes, reassignments, and sign-offs appear here automatically."
            />
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-line border border-line rounded-md">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-2.5 text-xs flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-code font-semibold text-ink">{log.action}</span>
                    <span className="text-ink-muted ml-2">by <span className="font-medium text-ink">{log.actorName}</span></span>
                    {log.changes && Object.keys(log.changes).length > 0 && (
                      <pre className="text-xs font-code text-ink-muted bg-sunken p-1.5 rounded mt-1 overflow-x-auto">{JSON.stringify(log.changes)}</pre>
                    )}
                  </div>
                  <span className="text-xs font-code text-ink-muted shrink-0">{new Date(log.at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export function RedFlagEarlyClosureModal({
  reasonInput,
  setReasonInput,
  onClose,
  onConfirm
}: {
  reasonInput: string;
  setReasonInput: (v: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      title="Authorize early closure"
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Confirm early closure
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">
          IATF rules require keeping this Red Flag Open until 3-month (90 days) sustenance is verified with zero recurrence. Provide formal justification as Plant Head to authorize early closure:
        </p>
        <Field label="Formal justification reason" required>
          <Textarea
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            placeholder="Enter formal justification (e.g. Line discontinued, permanent tooling redesign with zero recurrence)..."
            rows={4}
          />
        </Field>
      </div>
    </Dialog>
  );
}
