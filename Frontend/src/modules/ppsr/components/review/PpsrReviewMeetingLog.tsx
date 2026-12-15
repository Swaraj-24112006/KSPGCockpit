import React from 'react';
import { PpsrMeetingLog, PpsrReport } from '../../../../types';
import { Calendar, Plus } from 'lucide-react';
import { Badge, Button, Card, Checkbox, Dialog, EmptyState, Field, Input, Textarea } from '../../../../ui';

interface PpsrReviewMeetingLogProps {
  meetings: PpsrMeetingLog[];
  reports: PpsrReport[];
  setShowAddMeeting: (v: boolean) => void;
}

export function PpsrReviewMeetingLog({
  meetings,
  reports,
  setShowAddMeeting,
}: PpsrReviewMeetingLogProps) {
  return (
    <Card padding="md" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
        <h3 className="text-sm font-semibold text-ink">
          Steering committee review meeting minutes
        </h3>
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => setShowAddMeeting(true)}
        >
          Log meeting minutes
        </Button>
      </div>

      <div className="space-y-4">
        {(meetings || []).length === 0 ? (
          <EmptyState
            title="No meeting logs recorded yet"
            body="Log review findings, attendees, and discussed PPSR items to keep an audit trail."
            action={
              <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={() => setShowAddMeeting(true)}>
                Log meeting minutes
              </Button>
            }
          />
        ) : (
          (meetings || []).map((mtg, idx) => (
            <div key={mtg.id} className="bg-sunken border border-line p-5 rounded-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">
                    Session #{(meetings || []).length - idx}
                  </Badge>
                  <span className="text-xs font-semibold text-ink flex items-center gap-1 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-ink-muted" />
                    {mtg.meetingDate}
                  </span>
                </div>
                <div className="text-xs text-ink-muted font-medium tabular-nums">
                  Next review: {mtg.nextReviewDate || 'TBD'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-1">
                  <span className="text-xs font-medium text-ink-muted block">Chairperson / Lead</span>
                  <span className="text-xs font-semibold text-ink block">{mtg.chairperson}</span>
                  <span className="text-xs font-medium text-ink-muted block pt-1">Attendees</span>
                  <span className="text-xs text-ink block leading-tight">{mtg.attendees}</span>
                </div>

                <div className="md:col-span-8 space-y-2 border-t md:border-t-0 md:border-l border-line md:pl-4">
                  <div>
                    <span className="text-xs font-medium text-ink-muted block">Key decisions and action log</span>
                    <p className="text-xs text-ink leading-relaxed mt-0.5">{mtg.keyDiscussionPoints}</p>
                  </div>

                  {mtg.discussedPpsrIds && mtg.discussedPpsrIds.length > 0 && (
                    <div className="pt-1">
                      <span className="text-xs font-medium text-ink-muted block mb-1">Reviewed PPSRs</span>
                      <div className="flex flex-wrap gap-1.5">
                        {mtg.discussedPpsrIds.map(pid => {
                          const r = reports.find(report => report.id === pid);
                          return r ? (
                            <Badge key={pid} tone="info">
                              <span className="font-code">{r.ppsrNo}</span>
                            </Badge>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

interface PpsrReviewAddMeetingModalProps {
  reports: PpsrReport[];
  mtgDate: string;
  setMtgDate: (v: string) => void;
  mtgNextReviewDate: string;
  setMtgNextReviewDate: (v: string) => void;
  mtgChairperson: string;
  setMtgChairperson: (v: string) => void;
  mtgAttendees: string;
  setMtgAttendees: (v: string) => void;
  mtgSelectedPpsrIds: string[];
  setMtgSelectedPpsrIds: (v: string[]) => void;
  mtgKeyDiscussionPoints: string;
  setMtgKeyDiscussionPoints: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PpsrReviewAddMeetingModal({
  reports,
  mtgDate,
  setMtgDate,
  mtgNextReviewDate,
  setMtgNextReviewDate,
  mtgChairperson,
  setMtgChairperson,
  mtgAttendees,
  setMtgAttendees,
  mtgSelectedPpsrIds,
  setMtgSelectedPpsrIds,
  mtgKeyDiscussionPoints,
  setMtgKeyDiscussionPoints,
  onClose,
  onSubmit,
}: PpsrReviewAddMeetingModalProps) {
  return (
    <Dialog
      open={true}
      onClose={onClose}
      title="Log minutes of review meeting"
      size="md"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="ppsr-add-meeting-form" variant="primary">
            Save minutes
          </Button>
        </>
      }
    >
      <form id="ppsr-add-meeting-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Meeting date" required>
            <Input
              type="date"
              required
              value={mtgDate}
              onChange={(e) => setMtgDate(e.target.value)}
            />
          </Field>
          <Field label="Next review date">
            <Input
              type="date"
              value={mtgNextReviewDate}
              onChange={(e) => setMtgNextReviewDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Meeting chairperson / lead" required>
          <Input
            type="text"
            required
            value={mtgChairperson}
            onChange={(e) => setMtgChairperson(e.target.value)}
          />
        </Field>

        <Field label="Attendees" required>
          <Input
            type="text"
            required
            value={mtgAttendees}
            onChange={(e) => setMtgAttendees(e.target.value)}
          />
        </Field>

        <Field label="Associate reviewed PPSRs">
          <div className="bg-sunken border border-line rounded-md p-3 grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto">
            {reports.map(r => (
              <Checkbox
                key={r.id}
                label={r.ppsrNo}
                checked={mtgSelectedPpsrIds.includes(r.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setMtgSelectedPpsrIds([...mtgSelectedPpsrIds, r.id]);
                  } else {
                    setMtgSelectedPpsrIds(mtgSelectedPpsrIds.filter(id => id !== r.id));
                  }
                }}
              />
            ))}
          </div>
        </Field>

        <Field label="Key decisions and action plan" required>
          <Textarea
            required
            rows={4}
            placeholder="Record review findings, audit approvals, and next actions..."
            value={mtgKeyDiscussionPoints}
            onChange={(e) => setMtgKeyDiscussionPoints(e.target.value)}
          />
        </Field>
      </form>
    </Dialog>
  );
}
