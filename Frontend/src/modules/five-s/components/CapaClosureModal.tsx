import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Lock } from 'lucide-react';
import { Banner, Button, Dialog, Field, Input } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import { resolvePhotoObjectUrl } from '../hooks/usePhotoUrl';
import type { CapaTicketItem, UploadedPhoto, ZoneItem } from '../types';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { LiveCameraCapture } from './LiveCameraCapture';

interface CapaClosureModalProps {
  user: FiveSUserContext;
  ticket: CapaTicketItem;
  zone: ZoneItem;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const CapaClosureModal: React.FC<CapaClosureModalProps> = ({
  user,
  ticket,
  zone,
  onClose,
  onSaved,
  onNotify,
  onInspectPhoto,
}) => {
  const [afterPhoto, setAfterPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | undefined>(undefined);
  const [closureNotes, setClosureNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    resolvePhotoObjectUrl(ticket.before_photo_id)
      .then((u) => setBeforeUrl(u))
      .catch(() => {});
  }, [ticket.before_photo_id]);

  const canSubmit = Boolean(afterPhoto) && closureNotes.trim().length >= 5 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!afterPhoto || closureNotes.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      await fiveSApi.submitTicketClosure(ticket.id, afterPhoto.id, closureNotes.trim());
      onNotify(`Closure proof submitted for ${ticket.code}.`, 'ok');
      onClose();
      await onSaved();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit closure proof.';
      setError(msg);
      onNotify(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const isEscalated = ticket.status === 'ESCALATED_TO_MANAGER';

  return (
    <Dialog
      open={true}
      onClose={onClose}
      size="lg"
      title={`${isEscalated ? 'Manager escalated closure' : 'Team leader closure'} — ${ticket.code}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="text-xs font-semibold">
            {canSubmit ? (
              <span className="inline-flex items-center gap-1 text-ok-ink">
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} /> Ready to submit closure
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-warn-ink">
                <Lock className="w-4 h-4" strokeWidth={1.75} /> Upload live after photo and enter remarks
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={submitting}
              disabled={!canSubmit}
              onClick={handleSubmit}
            >
              {submitting ? 'Submitting...' : 'Submit after photo'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        <p className="text-xs text-ink-muted">
          {ticket.sub_line} · Shift {ticket.shift} · {ticket.category_label}
        </p>

        {error && <Banner tone="danger">{error}</Banner>}

        <div className="p-3 rounded-md border border-line bg-sunken/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex-1 min-w-[200px]">
            <div className="font-semibold text-ink">{ticket.description}</div>
            {ticket.escalation_reason && (
              <div className="text-xs font-semibold text-danger-ink mt-1">
                Escalation reason: {ticket.escalation_reason}
              </div>
            )}
          </div>
          <div className="text-right tabular-nums">
            <div className="text-xs text-ink-muted inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Elapsed / Target
            </div>
            <div className="font-semibold text-ink">
              {ticket.tat.formatted_actual} / {ticket.tat.formatted_target}
            </div>
          </div>
        </div>

        <LiveCameraCapture
          zone={zone}
          shift={ticket.shift}
          auditorName={user.display_name}
          label={`After photo for ${ticket.code}`}
          kind="after"
          uploadedPhoto={afterPhoto}
          previewUrl={previewUrl}
          onUploaded={(p, url) => {
            setAfterPhoto(p);
            setPreviewUrl(url);
          }}
          customReferencePhotoUrl={beforeUrl}
          customReferenceTitle={`Original before photo (${ticket.initiator_display_name})`}
          customReferenceCaption={ticket.description}
          compact
          onInspectPhoto={onInspectPhoto}
        />

        <Field label="Work completed remarks (minimum 5 characters)" required>
          <Input
            type="text"
            value={closureNotes}
            onChange={(e) => setClosureNotes(e.target.value)}
            placeholder="Explain corrective action completed..."
          />
        </Field>
      </div>
    </Dialog>
  );
};
