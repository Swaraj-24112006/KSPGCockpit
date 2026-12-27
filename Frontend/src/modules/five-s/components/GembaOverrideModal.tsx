import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Banner, Button, Dialog, Field, Select, Textarea } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AuditRecordItem,
  FiveSCategory,
  ShiftAssignmentItem,
  ShiftCode,
  UploadedPhoto,
  ZoneItem,
} from '../types';
import { createClientRequestId, getCurrentIstShift } from '../utils/assets';
import type { FiveSUserContext } from '../utils/fiveSAuth';
import { LiveCameraCapture } from './LiveCameraCapture';

interface GembaOverrideModalProps {
  user: FiveSUserContext;
  zone: ZoneItem;
  selectedDate: string;
  latestAudit: AuditRecordItem | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const GembaOverrideModal: React.FC<GembaOverrideModalProps> = ({
  user,
  zone,
  selectedDate,
  latestAudit,
  onClose,
  onSaved,
  onNotify,
  onInspectPhoto,
}) => {
  const allowedShifts = useMemo(() => {
    const all: ShiftCode[] = ['A', 'B', 'C'];
    if (user.five_s_shifts.includes('ALL')) return all;
    const filtered = all.filter((s) => user.five_s_shifts.includes(s));
    return filtered.length > 0 ? filtered : all;
  }, [user.five_s_shifts]);

  const initialShift: ShiftCode =
    latestAudit?.shift && allowedShifts.includes(latestAudit.shift)
      ? latestAudit.shift
      : allowedShifts.includes(getCurrentIstShift())
        ? getCurrentIstShift()
        : allowedShifts[0];

  const [outcome, setOutcome] = useState<'MISMATCH_PENALTY' | 'CONFIRMED'>('MISMATCH_PENALTY');
  const [category, setCategory] = useState<FiveSCategory>('SHINE');
  const [shift, setShift] = useState<ShiftCode>(initialShift);
  const [zoneAssignments, setZoneAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [assigneeUsername, setAssigneeUsername] = useState('');
  const [counterPhoto, setCounterPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(createClientRequestId());

  useEffect(() => {
    fiveSApi
      .getAssignments(zone.code)
      .then((rows) => setZoneAssignments(rows))
      .catch(() => setZoneAssignments([]));
  }, [zone.code]);

  const uniqueAssignees = useMemo(() => {
    const byUser = new Map<string, { username: string; display_name: string; role: string }>();
    for (const row of zoneAssignments) {
      if (!row.active || row.role !== 'team_leader') continue;
      if (row.zone !== zone.code) continue;
      if (row.shift !== shift && row.shift !== 'ALL') continue;
      if (!byUser.has(row.username)) {
        byUser.set(row.username, {
          username: row.username,
          display_name: row.display_name,
          role: row.role,
        });
      }
    }
    return Array.from(byUser.values());
  }, [zoneAssignments, zone.code, shift]);

  useEffect(() => {
    if (assigneeUsername && !uniqueAssignees.some((a) => a.username === assigneeUsername)) {
      setAssigneeUsername('');
    }
  }, [assigneeUsername, uniqueAssignees]);

  const canSubmit = Boolean(counterPhoto) && remarks.trim().length >= 5 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterPhoto || remarks.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      const saved = await fiveSApi.submitGembaOverride({
        zone: zone.code,
        sub_line: latestAudit?.sub_line || zone.sub_lines[0]?.code,
        date: selectedDate,
        shift,
        outcome,
        ...(outcome === 'MISMATCH_PENALTY' ? { category } : {}),
        ...(outcome === 'MISMATCH_PENALTY' && assigneeUsername ? { assignee_username: assigneeUsername } : {}),
        counter_photo_id: counterPhoto.id,
        remarks: remarks.trim(),
        client_request_id: requestIdRef.current,
      });
      onNotify(
        saved.outcome === 'MISMATCH_PENALTY'
          ? `Gemba mismatch logged on ${zone.short_name}: -20 points & ticket ${saved.ticket_code}.`
          : `Gemba floor verification confirmed on ${zone.short_name}.`,
        saved.outcome === 'MISMATCH_PENALTY' ? 'danger' : 'ok'
      );
      onClose();
      await onSaved();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to save Gemba override.';
      setError(msg);
      onNotify(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={true}
      onClose={onClose}
      size="lg"
      title={`Gemba floor check — ${zone.name}`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={outcome === 'MISMATCH_PENALTY' ? 'danger' : 'primary'}
            loading={submitting}
            disabled={!canSubmit}
            onClick={handleSubmit}
          >
            {submitting
              ? 'Saving...'
              : outcome === 'MISMATCH_PENALTY'
                ? 'Deduct 20 pts and create ticket'
                : 'Confirm verification'}
          </Button>
        </>
      }
    >
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        <p className="text-xs text-ink-muted">Verify shop-floor reality against today&apos;s latest audit</p>

        {error && <Banner tone="danger">{error}</Banner>}

        <Banner tone="info">
          {latestAudit ? (
            <span>
              Latest audit on {selectedDate}: <strong>{latestAudit.sub_line}</strong> · Shift {latestAudit.shift} ·{' '}
              {latestAudit.auditor_display_name} · Current score: <strong>{latestAudit.effective_score_pct}%</strong>
            </span>
          ) : (
            <span>No audit submitted yet on {selectedDate} for {zone.short_name}. Mismatch raises a 4-hour ticket.</span>
          )}
        </Banner>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            type="button"
            icon={AlertTriangle}
            variant={outcome === 'MISMATCH_PENALTY' ? 'danger' : 'secondary'}
            onClick={() => setOutcome('MISMATCH_PENALTY')}
          >
            Flag mismatch (-20 pts)
          </Button>
          <Button
            type="button"
            icon={CheckCircle2}
            variant={outcome === 'CONFIRMED' ? 'primary' : 'secondary'}
            onClick={() => setOutcome('CONFIRMED')}
          >
            Confirm floor verified (0 penalty)
          </Button>
        </div>

        <LiveCameraCapture
          zone={zone}
          shift={shift}
          auditorName={user.display_name}
          label={`Counter photo (${zone.short_name})`}
          kind="override"
          uploadedPhoto={counterPhoto}
          previewUrl={previewUrl}
          onUploaded={(p, url) => {
            setCounterPhoto(p);
            setPreviewUrl(url);
          }}
          compact
          onInspectPhoto={onInspectPhoto}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Shift">
            <Select value={shift} onChange={(e) => setShift(e.target.value as ShiftCode)}>
              {allowedShifts.map((s) => (
                <option key={s} value={s}>Shift {s}</option>
              ))}
            </Select>
          </Field>

          {outcome === 'MISMATCH_PENALTY' && (
            <>
              <Field label="Flagged 5S category">
                <Select value={category} onChange={(e) => setCategory(e.target.value as FiveSCategory)}>
                  <option value="CRITICAL_GATE">Critical gate</option>
                  <option value="SORT">1. Sort</option>
                  <option value="SET_IN_ORDER">2. Set in Order</option>
                  <option value="SHINE">3. Shine</option>
                  <option value="STANDARDIZE">4. Standardize</option>
                  <option value="SUSTAIN">5. Sustain</option>
                </Select>
              </Field>

              <Field label="Assign CAPA owner (optional)">
                <Select value={assigneeUsername} onChange={(e) => setAssigneeUsername(e.target.value)}>
                  <option value="">Default (Shift Team Leader)</option>
                  {uniqueAssignees.map((a) => (
                    <option key={a.username} value={a.username}>
                      {a.display_name} ({a.role})
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          )}
        </div>

        <Field label="Gemba observation notes (minimum 5 characters)" required>
          <Textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Describe floor verification findings..."
          />
        </Field>
      </div>
    </Dialog>
  );
};
