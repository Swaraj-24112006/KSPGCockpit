import React, { useRef, useState } from 'react';
import { Banner, Button, Card, Field, Input, Select } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { FiveSCategory, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { createClientRequestId } from '../utils/assets';
import { LiveCameraCapture } from './LiveCameraCapture';

interface QuickSpotFormProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  peopleError: string | null;
  onCreated: () => Promise<void>;
  onNotify: (message: string, tone?: 'ok' | 'danger') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const QuickSpotForm: React.FC<QuickSpotFormProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  peopleError,
  onCreated,
  onNotify,
  onInspectPhoto,
}) => {
  const [category, setCategory] = useState<FiveSCategory>('SHINE');
  const [photo, setPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [targetHours, setTargetHours] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(createClientRequestId());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo || description.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await fiveSApi.createQuickTicket({
        zone: zone.code,
        sub_line: subLineCode,
        shift,
        category,
        before_photo_id: photo.id,
        description: description.trim(),
        target_tat_hours: targetHours,
        client_request_id: requestIdRef.current,
      });
      requestIdRef.current = createClientRequestId();
      setPhoto(null);
      setPreviewUrl(null);
      setDescription('');
      onNotify(`Quick ticket ${created.code} created for ${subLineCode}.`, 'ok');
      await onCreated();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to create quick ticket.';
      setError(msg);
      onNotify(msg, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-line bg-sunken/50">
        <h3 className="text-sm font-semibold text-ink">
          Quick random spot ticket ({subLineCode} · Shift {shift})
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-3">
        {(error || peopleError) && <Banner tone="danger">{error || peopleError}</Banner>}

        <LiveCameraCapture
          zone={zone}
          shift={shift}
          auditorName={auditorName}
          label={`Before photo: quick spot (${subLineCode})`}
          kind="before"
          uploadedPhoto={photo}
          previewUrl={previewUrl}
          onUploaded={(uploaded, url) => {
            setPhoto(uploaded);
            setPreviewUrl(url);
          }}
          compact
          onInspectPhoto={onInspectPhoto}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="5S / Safety category">
            <Select
              value={category}
              onChange={(e) => {
                const next = e.target.value as FiveSCategory;
                setCategory(next);
                setTargetHours(next === 'CRITICAL_GATE' ? 2 : 4);
              }}
            >
              <option value="CRITICAL_GATE">Critical gate (2h)</option>
              <option value="SORT">1. Sort</option>
              <option value="SET_IN_ORDER">2. Set in Order</option>
              <option value="SHINE">3. Shine</option>
              <option value="STANDARDIZE">4. Standardize</option>
              <option value="SUSTAIN">5. Sustain</option>
            </Select>
          </Field>

          <Field label="Target TAT (hours)">
            <Select
              value={targetHours}
              onChange={(e) => setTargetHours(Number(e.target.value))}
            >
              <option value={2}>2 hours</option>
              <option value={4}>4 hours</option>
              <option value={8}>8 hours</option>
            </Select>
          </Field>

          <Field label="Description (minimum 5 characters)" required>
            <Input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe issue observed..."
              required
            />
          </Field>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            loading={submitting}
            disabled={submitting || Boolean(peopleError) || !photo || description.trim().length < 5}
          >
            {submitting ? 'Submitting...' : 'Submit quick ticket'}
          </Button>
        </div>
      </form>
    </Card>
  );
};
