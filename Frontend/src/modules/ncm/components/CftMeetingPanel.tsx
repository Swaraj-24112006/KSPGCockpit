import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, ExternalLink, Paperclip, Trash2, Upload } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
  Textarea,
} from '../../../ui';
import type { CftActionStatus, DispositionType, NcmItemDto } from '../types';

interface CftMeetingPanelProps {
  item: NcmItemDto;
  canEdit: boolean;
  busy: boolean;
  onSaveMeeting?: (payload: {
    version: number;
    attendees: string;
    observations: string;
    root_cause: string;
    recommendation: DispositionType | '';
    meeting_notes: string;
  }) => Promise<void>;
  onCreateAction?: (payload: {
    title: string;
    owner_name: string;
    due_date: string | null;
    description: string;
  }) => Promise<void>;
  onUpdateActionStatus?: (actionId: number, status: CftActionStatus) => Promise<void>;
  onDeleteAction?: (actionId: number) => Promise<void>;
  onUploadEvidence?: (form: FormData) => Promise<void>;
  onDeleteEvidence?: (evidenceId: number) => Promise<void>;
}

const ACTION_TONE: Record<CftActionStatus, 'neutral' | 'warn' | 'ok'> = {
  open: 'neutral',
  in_progress: 'warn',
  completed: 'ok',
};

export const CftMeetingPanel: React.FC<CftMeetingPanelProps> = ({
  item,
  canEdit,
  busy,
  onSaveMeeting,
  onCreateAction,
  onUpdateActionStatus,
  onDeleteAction,
  onUploadEvidence,
  onDeleteEvidence,
}) => {
  const [attendees, setAttendees] = useState(item.cft_meeting?.attendees || '');
  const [observations, setObservations] = useState(item.cft_meeting?.observations || '');
  const [rootCause, setRootCause] = useState(item.cft_meeting?.root_cause || '');
  const [recommendation, setRecommendation] = useState<DispositionType | ''>(
    item.cft_meeting?.recommendation || ''
  );
  const [meetingNotes, setMeetingNotes] = useState(item.cft_meeting?.meeting_notes || '');

  const [actionTitle, setActionTitle] = useState('');
  const [actionOwner, setActionOwner] = useState('');
  const [actionDue, setActionDue] = useState('');
  const [actionDesc, setActionDesc] = useState('');

  const [evTitle, setEvTitle] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evFile, setEvFile] = useState<File | null>(null);

  useEffect(() => {
    setAttendees(item.cft_meeting?.attendees || '');
    setObservations(item.cft_meeting?.observations || '');
    setRootCause(item.cft_meeting?.root_cause || '');
    setRecommendation(item.cft_meeting?.recommendation || '');
    setMeetingNotes(item.cft_meeting?.meeting_notes || '');
  }, [item.id, item.version, item.cft_meeting]);

  const actions = item.cft_action_items || [];
  const evidenceList = item.cft_evidence || [];

  const handleMeetingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveMeeting || !observations.trim()) return;
    await onSaveMeeting({
      version: item.version,
      attendees,
      observations,
      root_cause: rootCause,
      recommendation,
      meeting_notes: meetingNotes,
    });
  };

  const handleAddAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateAction || !actionTitle.trim()) return;
    await onCreateAction({
      title: actionTitle.trim(),
      owner_name: actionOwner.trim(),
      due_date: actionDue || null,
      description: actionDesc.trim(),
    });
    setActionTitle('');
    setActionOwner('');
    setActionDue('');
    setActionDesc('');
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUploadEvidence || !evFile) return;
    const form = new FormData();
    form.append('file', evFile);
    if (evTitle.trim()) form.append('title', evTitle.trim());
    if (evNotes.trim()) form.append('notes', evNotes.trim());
    await onUploadEvidence(form);
    setEvTitle('');
    setEvNotes('');
    setEvFile(null);
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
            <ClipboardList className="w-4 h-4 text-brand shrink-0" />
            <span>CFT meeting &amp; observations</span>
          </div>
          {!canEdit && <Badge tone="neutral">Read-only (assigned CFT members only)</Badge>}
        </div>

        {canEdit && onSaveMeeting ? (
          <form onSubmit={handleMeetingSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Participants / attendees">
                <Input
                  type="text"
                  value={attendees}
                  onChange={(e) => setAttendees(e.target.value)}
                  placeholder="Process Eng, Quality Eng, Line Lead"
                />
              </Field>
              <Field label="CFT recommendation">
                <Select
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value as DispositionType | '')}
                >
                  <option value="">Select recommendation...</option>
                  <option value="rework">Rework</option>
                  <option value="scrap">Scrap</option>
                  <option value="return_to_process">Return to process</option>
                  <option value="return_to_vendor">Return to vendor</option>
                </Select>
              </Field>
            </div>
            <Field label="Observations & findings" required>
              <Textarea
                rows={2}
                required
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Document technical findings from CFT inspection and review..."
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Root cause summary">
                <Textarea
                  rows={2}
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  placeholder="Suspected root cause..."
                />
              </Field>
              <Field label="Meeting notes">
                <Textarea
                  rows={2}
                  value={meetingNotes}
                  onChange={(e) => setMeetingNotes(e.target.value)}
                  placeholder="Additional CFT remarks..."
                />
              </Field>
            </div>
            <Button type="submit" variant="primary" size="sm" loading={busy}>
              Save CFT meeting findings
            </Button>
          </form>
        ) : item.cft_meeting ? (
          <div className="p-3 rounded-md bg-sunken border border-line text-xs space-y-1.5">
            <div>
              <span className="font-semibold text-ink">Participants: </span>
              <span className="text-ink-muted">{item.cft_meeting.attendees || 'Not specified'}</span>
            </div>
            <div>
              <span className="font-semibold text-ink">Observations: </span>
              <span className="text-ink">{item.cft_meeting.observations}</span>
            </div>
            {item.cft_meeting.root_cause && (
              <div>
                <span className="font-semibold text-ink">Root cause: </span>
                <span className="text-ink-muted">{item.cft_meeting.root_cause}</span>
              </div>
            )}
            {item.cft_meeting.recommendation && (
              <div>
                <Badge tone="info">Recommendation: {item.cft_meeting.recommendation}</Badge>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-ink-muted">No CFT meeting findings recorded yet.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="text-sm font-semibold text-ink">
          CFT action items ({actions.length})
        </div>
        <div className="space-y-2">
          {actions.map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-md bg-sunken border border-line text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">{act.title}</span>
                  <Badge tone={ACTION_TONE[act.status]}>
                    {act.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="text-ink-muted">
                  Owner: {act.owner_name || act.created_by_username}
                  {act.due_date ? ` · Due ${act.due_date}` : ''}
                </div>
                {act.description && <div className="text-ink-muted">{act.description}</div>}
              </div>

              {canEdit && onUpdateActionStatus && onDeleteAction && (
                <div className="flex items-center gap-1.5">
                  {act.status !== 'completed' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={CheckCircle2}
                      disabled={busy}
                      onClick={() => void onUpdateActionStatus(act.id, 'completed')}
                    >
                      Mark done
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    disabled={busy}
                    onClick={() => void onDeleteAction(act.id)}
                    aria-label={`Remove ${act.title}`}
                  />
                </div>
              )}
            </div>
          ))}
          {actions.length === 0 && (
            <p className="text-xs text-ink-muted">No action items logged yet.</p>
          )}
        </div>

        {canEdit && onCreateAction && (
          <form onSubmit={handleAddAction} className="space-y-2.5 pt-2 border-t border-line">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Field label="Action item title" required>
                <Input
                  type="text"
                  required
                  value={actionTitle}
                  onChange={(e) => setActionTitle(e.target.value)}
                  placeholder="Verify torque wrench spec"
                />
              </Field>
              <Field label="Action owner">
                <Input
                  type="text"
                  value={actionOwner}
                  onChange={(e) => setActionOwner(e.target.value)}
                  placeholder="Assignee name"
                />
              </Field>
              <Field label="Due date">
                <Input
                  type="date"
                  value={actionDue}
                  onChange={(e) => setActionDue(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Details (optional)">
              <Input
                type="text"
                value={actionDesc}
                onChange={(e) => setActionDesc(e.target.value)}
                placeholder="Verification step or containment task..."
              />
            </Field>
            <Button type="submit" variant="secondary" size="sm" loading={busy}>
              Add action item
            </Button>
          </form>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <Paperclip className="w-4 h-4 text-brand shrink-0" />
          <span>Evidence attachments ({evidenceList.length})</span>
        </div>

        <div className="space-y-2">
          {evidenceList.map((ev) => (
            <div
              key={ev.id}
              className="p-2.5 rounded-md bg-sunken border border-line text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold text-ink truncate">{ev.title}</div>
                <div className="text-ink-muted truncate">
                  {ev.file_name} · Uploaded by {ev.uploaded_by_username}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {ev.file_url && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ExternalLink}
                    onClick={() => window.open(ev.file_url, '_blank', 'noopener,noreferrer')}
                  >
                    View file
                  </Button>
                )}
                {canEdit && onDeleteEvidence && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    disabled={busy}
                    onClick={() => void onDeleteEvidence(ev.id)}
                    aria-label={`Remove ${ev.title}`}
                  />
                )}
              </div>
            </div>
          ))}
          {evidenceList.length === 0 && (
            <p className="text-xs text-ink-muted">No CFT evidence files attached yet.</p>
          )}
        </div>

        {canEdit && onUploadEvidence && (
          <form onSubmit={handleUpload} className="space-y-2.5 pt-2 border-t border-line">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Field label="Evidence title">
                <Input
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Inspection report or photo"
                />
              </Field>
              <Field label="Attachment file (max 5 MB)" required>
                <input
                  type="file"
                  required
                  onChange={(e) => setEvFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-ink file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border file:border-line file:bg-sunken file:text-ink"
                />
              </Field>
            </div>
            <Field label="Evidence notes (optional)">
              <Input
                type="text"
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                placeholder="Context for QA review..."
              />
            </Field>
            <Button type="submit" variant="secondary" size="sm" icon={Upload} loading={busy} disabled={!evFile}>
              Attach evidence
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};
